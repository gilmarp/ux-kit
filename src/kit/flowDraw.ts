// The drawing of the FlowDiagram in canvas, with Konva. This file and Konva load only when the diagram shows.
import { Animation } from 'konva/lib/Animation.js'
import { Group } from 'konva/lib/Group.js'
import { Layer } from 'konva/lib/Layer.js'
import { Stage } from 'konva/lib/Stage.js'
import type { Shape } from 'konva/lib/Shape.js'
import { Arc } from 'konva/lib/shapes/Arc.js'
import { Circle } from 'konva/lib/shapes/Circle.js'
import { Line } from 'konva/lib/shapes/Line.js'
import { Path } from 'konva/lib/shapes/Path.js'
import { Rect } from 'konva/lib/shapes/Rect.js'
import { Text, type TextConfig } from 'konva/lib/shapes/Text.js'
import { curveAt, dotCount, flowLayout, laneShifts, linkCurve, type FlowBox, type FlowCurve, type FlowLink, type FlowNode } from './flowLayout'

/** The theme colors, already read from the tokens. Canvas does not understand var(). */
export type FlowPalette = {
  font: string
  paper: string
  ink: string
  ink2: string
  muted: string
  line: string
  lineStrong: string
  primary: string
  primarySoft: string
  coral: string
  amber: string
  danger: string
  warning: string
}

export type FlowInput = {
  nodes: FlowNode[]
  links: FlowLink[]
  width: number
  height: number
  palette: FlowPalette
  /** No animation: nothing moves, nothing pulses and the nodes change place at once. */
  still: boolean
  clickable: boolean
}

export type FlowHandle = {
  update(input: FlowInput): void
  /** Highlights a node, like the mouse does. It is for the keyboard focus. */
  setFocus(id: string | null): void
  destroy(): void
}

type Shown = { x: number; cy: number; scale: number; opacity: number }
type Drawn = { link: FlowLink; shift: number; path: Path; label?: Text; dots: Circle[]; curve?: FlowCurve }

const MOVE_MS = 450
const BLOCKS = 12

export function createFlow(el: HTMLDivElement, on: { click: (id: string) => void }): FlowHandle {
  const stage = new Stage({ container: el, width: 1, height: 1 })
  const back = new Layer({ listening: false })
  const moving = new Layer({ listening: false })
  const front = new Layer()
  stage.add(back, moving, front)

  let input: FlowInput | null = null
  let boxes = new Map<string, FlowBox>()
  const shown = new Map<string, Shown>()
  let from = new Map<string, Shown>()
  const target = new Map<string, Shown>()
  const leaving = new Set<string>()
  const groups = new Map<string, Group>()
  const frames = new Map<string, { shape: Shape; node: FlowNode }>()
  let drawn: Drawn[] = []
  let pulses: { id: string; ring: Circle }[] = []
  let moveStart = 0
  let hover: string | null = null
  let focus: string | null = null
  const hot = () => hover ?? focus

  /* ---------- parts ---------- */

  const text = (p: FlowPalette, config: TextConfig) => new Text({ fontFamily: p.font, fontSize: 12, fill: p.muted, wrap: 'none', ellipsis: true, listening: false, ...config })
  const toneColor = (p: FlowPalette, node: FlowNode) => (node.tone === 'bad' ? p.coral : node.tone === 'warn' ? p.amber : p.primary)

  // the border of a node: the mouse highlight comes first, then the state
  function outline(p: FlowPalette, node: FlowNode, isHot: boolean) {
    if (isHot) return { stroke: p.primary, strokeWidth: 2 }
    if (node.tone === 'bad') return { stroke: p.coral, strokeWidth: 1.5 }
    if (node.tone === 'warn') return { stroke: p.amber, strokeWidth: 1.5 }
    if (node.kind === 'hub') return { stroke: p.primary, strokeWidth: 2 }
    if (node.active) return { stroke: p.primary, strokeWidth: 1.5 }
    return { stroke: p.lineStrong, strokeWidth: 1 }
  }

  // The origin of the group is at the left and at half the height, so shrinking does not move the node.
  function buildNode(p: FlowPalette, node: FlowNode, box: FlowBox) {
    const group = new Group()
    const inner = new Group({ opacity: node.idle ? 0.55 : 1 })
    group.add(inner)
    const { w, h } = box
    const top = -h / 2
    let frame: Shape

    if (box.kind === 'hub') {
      const r = w / 2
      frame = new Circle({ x: r, y: 0, radius: r, fill: p.paper })
      inner.add(frame)
      inner.add(text(p, { text: node.title, x: 6, y: node.text ? -15 : -7, width: w - 12, align: 'center', fontSize: 13, fontStyle: '600', fill: p.ink }))
      if (node.text) inner.add(text(p, { text: node.text, x: 6, y: 3, width: w - 12, align: 'center', fontSize: 11 }))
    } else if (box.kind === 'dot') {
      frame = new Circle({ x: w / 2, y: 4, radius: 6, fill: toneColor(p, node) })
      inner.add(frame)
      inner.add(text(p, { text: node.title, x: w / 2 - 70, y: top, width: 140, align: 'center', fontSize: 11, fill: p.ink2 }))
    } else if (box.kind === 'meter') {
      frame = new Rect({ x: 0, y: top, width: w, height: h, cornerRadius: 18, fill: p.paper })
      inner.add(frame)
      inner.add(text(p, { text: node.title, x: 12, y: top + 18, width: w - 24, align: 'center', fontSize: 14, fontStyle: '600', fill: p.ink }))
      if (node.text) inner.add(text(p, { text: node.text, x: 12, y: top + 38, width: w - 24, align: 'center' }))
      const cx = w / 2
      const cy = 12
      const part = node.meter && node.meter.max > 0 ? Math.max(0, Math.min(1, node.meter.value / node.meter.max)) : 0
      inner.add(new Arc({ x: cx, y: cy, innerRadius: 40, outerRadius: 48, angle: 360, fill: p.line, listening: false }))
      if (part > 0) inner.add(new Arc({ x: cx, y: cy, innerRadius: 40, outerRadius: 48, angle: 360 * part, rotation: -90, fill: toneColor(p, node), listening: false }))
      if (node.meter?.markAt !== undefined) {
        const angle = node.meter.markAt * 2 * Math.PI - Math.PI / 2
        inner.add(new Line({ points: [cx + Math.cos(angle) * 35, cy + Math.sin(angle) * 35, cx + Math.cos(angle) * 53, cy + Math.sin(angle) * 53], stroke: p.coral, strokeWidth: 2, listening: false }))
      }
      inner.add(text(p, { text: node.value ?? (node.meter ? node.meter.value.toLocaleString() : ''), x: cx - 38, y: cy - 14, width: 76, align: 'center', fontSize: 15, fontStyle: '600', fill: p.ink }))
      inner.add(text(p, { text: `${(part * 100).toFixed(part > 0 && part < 0.1 ? 1 : 0)}%`, x: cx - 38, y: cy + 4, width: 76, align: 'center', fontSize: 11 }))
      if (node.caption) inner.add(text(p, { text: node.caption, x: 12, y: -top - 32, width: w - 24, align: 'center' }))
    } else {
      // In the grid the card is lower: below 50px the two lines get closer, and below 34px only
      // the title and the value fit.
      const one = h < 34
      const tight = h < 50
      const line1 = tight ? top + Math.max(3, (h - 30) / 2) : top + 11
      const line2 = tight ? line1 + 16 : top + 29
      frame = new Rect({ x: 0, y: top, width: w, height: h, cornerRadius: Math.min(14, h / 2), fill: p.paper })
      inner.add(frame)
      const queue = box.kind === 'queue'
      const right = node.value || (!queue && node.caption) ? Math.min(96, w * 0.42) : 0
      const single = one || (!queue && !node.text)
      inner.add(text(p, { text: node.title, x: 14, y: single ? -7 : line1, width: w - 28 - right, fontSize: 13, fontStyle: '600', fill: p.ink }))
      if (node.value) inner.add(text(p, { text: node.value, x: w - 14 - right, y: one || (single && !node.caption) ? -7 : line1, width: right, align: 'right', fontSize: 13, fontStyle: '600', fill: node.tone === 'bad' ? p.danger : node.tone === 'warn' ? p.warning : p.ink }))
      if (queue) {
        const part = node.queue && node.queue.max > 0 ? Math.max(0, Math.min(1, node.queue.value / node.queue.max)) : 0
        const full = Math.round(part * BLOCKS)
        const step = (w - 28 + 3) / BLOCKS
        for (let i = 0; i < BLOCKS; i++) inner.add(new Rect({ x: 14 + i * step, y: top + 33, width: step - 3, height: 8, cornerRadius: 3, fill: i < full ? toneColor(p, node) : p.line, listening: false }))
      } else if (!one) {
        if (node.text) inner.add(text(p, { text: node.text, x: 14, y: line2, width: w - 28 - right }))
        if (node.caption) inner.add(text(p, { text: node.caption, x: w - 14 - right, y: line2, width: right, align: 'right' }))
      }
      if (node.badge) {
        const label = text(p, { text: node.badge, fontSize: 10.5, fontStyle: '600', fill: p.ink2, ellipsis: false })
        const bw = label.width() + 14
        inner.add(new Rect({ x: w - bw - 10, y: top - 9, width: bw, height: 18, cornerRadius: 9, fill: p.paper, stroke: toneColor(p, node), strokeWidth: 1, listening: false }))
        label.position({ x: w - bw - 3, y: top - 5 })
        inner.add(label)
      }
    }

    frame.setAttrs(outline(p, node, hot() === node.id))
    frames.set(node.id, { shape: frame, node })
    group.on('mouseenter', () => {
      hover = node.id
      applyHot()
    })
    group.on('mouseleave', () => {
      if (hover === node.id) hover = null
      applyHot()
    })
    group.on('click tap', () => on.click(node.id))
    return group
  }

  function buildLinks(next: FlowInput) {
    back.destroyChildren()
    moving.destroyChildren()
    const p = next.palette
    const shifts = laneShifts(next.links)
    const maxRate = Math.max(0, ...next.links.map((l) => (l.held ? 0 : (l.rate ?? 0))))
    const stroke = (l: FlowLink) => (l.held ? p.lineStrong : l.tone === 'coral' ? p.coral : l.tone === 'amber' ? p.amber : l.tone === 'neutral' ? p.lineStrong : p.primarySoft)
    const dotColor = (l: FlowLink) => (l.tone === 'coral' ? p.coral : l.tone === 'amber' ? p.amber : l.tone === 'neutral' ? p.muted : p.primary)
    drawn = []
    next.links.forEach((link, i) => {
      if (!boxes.has(link.from) || !boxes.has(link.to) || leaving.has(link.from) || leaving.has(link.to) || link.from === link.to) return
      const weight = link.weight ?? 2
      const path = new Path({ stroke: stroke(link), strokeWidth: weight, dash: link.held ? [Math.max(3, weight * 0.5), Math.max(6, weight * 2.2)] : undefined, lineCap: 'round', opacity: weight > 4 && !link.held ? 0.45 : 1 })
      back.add(path)
      const label = link.label ? text(p, { text: link.label, width: 200, align: 'center' }) : undefined
      if (label) back.add(label)
      const count = next.still ? 0 : dotCount(link, maxRate)
      const dots = Array.from({ length: count }, () => new Circle({ radius: link.tone === 'coral' ? 3.5 : 4.5, fill: dotColor(link) }))
      dots.forEach((d) => moving.add(d))
      drawn.push({ link, shift: shifts[i], path, label, dots })
    })
    pulses = next.still
      ? []
      : next.nodes
          .filter((n) => n.kind === 'hub' && n.active && boxes.has(n.id))
          .map((n) => {
            const ring = new Circle({ stroke: toneColor(p, n), strokeWidth: 2 })
            moving.add(ring)
            return { id: n.id, ring }
          })
  }

  /* ---------- place and movement ---------- */

  // Puts each node and each link where `shown` says. The links leave from the border of the node, so they move with it.
  function place() {
    for (const [id, group] of groups) {
      const s = shown.get(id)
      if (s) group.setAttrs({ x: s.x, y: s.cy, scaleX: s.scale, scaleY: s.scale, opacity: s.opacity })
    }
    for (const d of drawn) {
      const a = boxes.get(d.link.from)
      const b = boxes.get(d.link.to)
      const sa = shown.get(d.link.from)
      const sb = shown.get(d.link.to)
      if (!a || !b || !sa || !sb) continue
      const c = linkCurve(a, sa, b, sb, d.shift)
      d.curve = c
      d.path.data(`M${c.a.x},${c.a.y} C${c.c1.x},${c.c1.y} ${c.c2.x},${c.c2.y} ${c.b.x},${c.b.y}`)
      d.path.opacity(Math.min(sa.opacity, sb.opacity) * ((d.link.weight ?? 2) > 4 && !d.link.held ? 0.45 : 1))
      if (d.label) {
        const mid = curveAt(c, 0.5)
        const half = (d.link.weight ?? 2) / 2
        d.label.position({ x: mid.x - 100, y: d.shift > 0 ? mid.y + half + 6 : mid.y - half - 18 })
      }
    }
  }

  function moveDots(seconds: number) {
    for (const d of drawn) {
      if (!d.curve || d.dots.length === 0) continue
      const length = Math.abs(d.curve.b.x - d.curve.a.x) + Math.abs(d.curve.b.y - d.curve.a.y) / 2
      const lap = Math.max(1.1, Math.min(3, length / 110))
      d.dots.forEach((dot, k) => dot.position(curveAt(d.curve!, (seconds / lap + k / d.dots.length) % 1)))
    }
    for (const pulse of pulses) {
      const box = boxes.get(pulse.id)
      const s = shown.get(pulse.id)
      if (!box || !s) continue
      const part = (seconds % 2.4) / 2.4
      pulse.ring.setAttrs({ x: s.x + box.w / 2, y: s.cy, radius: box.w / 2 + part * 16, opacity: 0.5 * (1 - part) * s.opacity })
    }
  }

  function dropLeaving() {
    for (const id of leaving) {
      groups.get(id)?.destroy()
      groups.delete(id)
      frames.delete(id)
      shown.delete(id)
      target.delete(id)
      boxes.delete(id)
    }
    leaving.clear()
  }

  function settle() {
    for (const [id, t] of target) shown.set(id, { ...t })
    moveStart = 0
    dropLeaving()
    place()
  }

  // Starts to take the nodes from where they are to the target. With no animation, they go at once.
  function startMove() {
    if (!input) return
    if (input.still) {
      settle()
      moveDots(0)
      stage.batchDraw()
      return
    }
    from = new Map([...shown].map(([id, s]) => [id, { ...s }]))
    moveStart = performance.now()
    if (!animation.isRunning()) animation.start()
  }

  const animation = new Animation(() => {
    const now = performance.now()
    if (moveStart) {
      const part = Math.min(1, (now - moveStart) / MOVE_MS)
      const eased = 1 - Math.pow(1 - part, 3)
      for (const [id, t] of target) {
        const f = from.get(id) ?? t
        shown.set(id, { x: f.x + (t.x - f.x) * eased, cy: f.cy + (t.cy - f.cy) * eased, scale: f.scale + (t.scale - f.scale) * eased, opacity: f.opacity + (t.opacity - f.opacity) * eased })
      }
      if (part >= 1) settle()
      else place()
      back.batchDraw()
      front.batchDraw()
    }
    moveDots(now / 1000)
  }, moving)

  // The node under the mouse, or with the focus, shows at full size above the ones next to it. Nothing else moves.
  function applyHot() {
    if (!input) return
    const id = hot()
    for (const [key, t] of target) {
      const box = boxes.get(key)
      if (box && !leaving.has(key)) t.scale = key === id ? 1 : box.scale
    }
    for (const [key, { shape, node }] of frames) shape.setAttrs(outline(input.palette, node, key === id))
    if (id) groups.get(id)?.moveToTop()
    const node = id ? input.nodes.find((n) => n.id === id) : undefined
    el.title = node ? [node.title, node.text].filter(Boolean).join(', ') : ''
    el.style.cursor = node && input.clickable && node.clickable !== false ? 'pointer' : ''
    startMove()
    front.batchDraw()
  }

  return {
    update(next) {
      input = next
      const { boxes: placed, zoom } = flowLayout(next.nodes, next.width, next.height)
      stage.size({ width: next.width, height: next.height })
      stage.scale({ x: zoom, y: zoom })
      const old = boxes
      boxes = new Map(placed.map((b) => [b.id, b]))
      if (hover && !boxes.has(hover)) hover = null

      // A node that left stays a bit longer, fading out. A node that came back is no longer leaving.
      for (const id of [...shown.keys()]) {
        if (boxes.has(id)) leaving.delete(id)
        else if (old.has(id) && !next.still) {
          boxes.set(id, old.get(id)!)
          leaving.add(id)
          target.set(id, { ...shown.get(id)!, opacity: 0 })
        } else leaving.add(id)
      }
      if (next.still) dropLeaving()

      const seen = new Set<string>()
      for (const node of next.nodes) {
        const box = boxes.get(node.id)
        if (!box || seen.has(node.id)) continue
        seen.add(node.id)
        groups.get(node.id)?.destroy()
        const group = buildNode(next.palette, node, box)
        groups.set(node.id, group)
        front.add(group)
        const goal = { x: box.x, cy: box.cy, scale: hot() === node.id ? 1 : box.scale, opacity: 1 }
        target.set(node.id, goal)
        // the new node shows in its own place, only the opacity grows
        if (!shown.has(node.id)) shown.set(node.id, { ...goal, opacity: next.still ? 1 : 0 })
      }
      const top = hot()
      if (top) groups.get(top)?.moveToTop()

      buildLinks(next)
      place()
      startMove()
      if (next.still) animation.stop()
      stage.batchDraw()
    },
    setFocus(id) {
      focus = id
      applyHot()
    },
    destroy() {
      animation.stop()
      stage.destroy()
    },
  }
}
