// Math of the FlowDiagram: where each node goes and which path each link takes. It does not draw anything.

export type FlowKind = 'card' | 'hub' | 'meter' | 'queue' | 'dot'
export type FlowTone = 'default' | 'warn' | 'bad'
export type FlowLinkTone = 'primary' | 'coral' | 'amber' | 'neutral'

export type FlowNode = {
  id: string
  /** Column of the node, from left to right. The numbers can have gaps. */
  column: number
  /**
   * The shape of the node. `card` is a box with title, text and a value at the right. `hub` is a circle, for
   * what controls or splits the flow. `meter` is a box with a usage ring. `queue` is a box with
   * blocks that fill up. `dot` is a dot with a label. The default is `card`.
   */
  kind?: FlowKind
  title: string
  text?: string
  /** Main number: at the right in `card` and `queue`, inside the ring in `meter`. */
  value?: string
  /** Small text under the value. In `meter` it stays at the bottom of the box. */
  caption?: string
  /** `warn` paints in amber and `bad` in coral. */
  tone?: FlowTone
  /** Highlights the border. In `hub` it turns on the pulsing ring. */
  active?: boolean
  /** Fades the node. */
  idle?: boolean
  /**
   * With `false`, the node does not react to the click even with `onNodeClick` or `renderDetail`: the cursor does not
   * change, it is not a button in the keyboard list and it does not open the panel. The default is `true`.
   */
  clickable?: boolean
  /** Small tag at the top corner. Works in `card` and `queue`. */
  badge?: string
  /** For `meter`. `markAt` is a mark on the ring, from 0 to 1, for example the limit. */
  meter?: { value: number; max: number; markAt?: number }
  /** For `queue`: how much of the queue is full. */
  queue?: { value: number; max: number }
}

export type FlowLink = {
  from: string
  to: string
  tone?: FlowLinkTone
  /** How much goes through the link. It becomes the number of moving dots, compared with the highest rate in the diagram. */
  rate?: number
  /** Stopped link: it is dashed and has no dots. */
  held?: boolean
  label?: string
  /** Line width in px. The default is 2. */
  weight?: number
}

export type FlowBox = {
  id: string
  kind: FlowKind
  x: number
  cy: number
  w: number
  h: number
  scale: number
  /** In the grid, 1 is the front row. In 3D it floats, and the links of the back row go under it. */
  level?: number
}
export type FlowPoint = { x: number; y: number }
/** Where the node is now: the left, the vertical middle and how much of its size it has. */
export type FlowSpot = { x: number; cy: number; scale: number }
export type FlowCurve = { a: FlowPoint; c1: FlowPoint; c2: FlowPoint; b: FlowPoint }

const PAD = 16
const GAP_Y = 14
const GAP_X = 72
const MIN_FIT = 0.5
const LANE = 28
const MAX_DOTS = 6
// The grid: a column with only cards, with this many or more, becomes two rows.
const GRID_FROM = 6
const GRID_W = 180
const GRID_MIN_W = 150
const GRID_GAP_X = 14
const GRID_GAP_Y = 8
const GRID_MIN_H = 22

// Size of each kind. `min` is how far the width shrinks when there is little space.
const SIZE: Record<FlowKind, { w: number; h: number; min: number; shrinks: boolean }> = {
  card: { w: 240, h: 54, min: 150, shrinks: true },
  queue: { w: 240, h: 54, min: 150, shrinks: true },
  meter: { w: 220, h: 220, min: 180, shrinks: false },
  hub: { w: 92, h: 92, min: 92, shrinks: false },
  dot: { w: 16, h: 34, min: 16, shrinks: true },
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/**
 * Puts the nodes in columns. The first column is at the left, the last one at the right, and the space left is
 * split between them. If there is little width, the boxes get narrower; if it still does not fit, the whole
 * drawing shrinks (`zoom` below 1). In a column with too many nodes for the height, the cards shrink
 * down to half (`scale`).
 *
 * A column with only cards, 6 or more, becomes a grid of two rows. If there is little height, the
 * cards get lower (a smaller `h`) and not smaller. The back row is half a line lower, so its links
 * go through the gaps of the front row.
 */
export function flowLayout(nodes: FlowNode[], width: number, height: number): { boxes: FlowBox[]; zoom: number } {
  const seen = new Set<string>()
  const list = nodes.filter((n) => !seen.has(n.id) && seen.add(n.id))
  const columns = [...new Set(list.map((n) => n.column))].sort((a, b) => a - b)
  if (columns.length === 0 || width <= 0) return { boxes: [], zoom: 1 }
  const inColumn = columns.map((c) => list.filter((n) => n.column === c))
  const kindOf = (n: FlowNode) => n.kind ?? 'card'

  const inGrid = inColumn.map((items) => {
    return items.length >= GRID_FROM && items.every((n) => kindOf(n) === 'card')
  })
  let widths = inColumn.map((items, c) => (inGrid[c] ? 2 * GRID_W + GRID_GAP_X : Math.max(...items.map((n) => SIZE[kindOf(n)].w))))
  const mins = inColumn.map((items, c) => (inGrid[c] ? 2 * GRID_MIN_W + GRID_GAP_X : Math.max(...items.map((n) => SIZE[kindOf(n)].min))))
  const fixed = 2 * PAD + (columns.length - 1) * GAP_X
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
  let zoom = 1
  const over = fixed + sum(widths) - width
  if (over > 0) {
    const room = sum(widths) - sum(mins)
    if (over <= room) widths = widths.map((w, i) => w - ((w - mins[i]) * over) / room)
    else {
      widths = mins
      zoom = width / (fixed + sum(mins))
    }
  }
  // the drawing is done in this area and then shrunk by the zoom
  const areaW = width / zoom
  const areaH = height / zoom
  const gap = columns.length > 1 ? (areaW - 2 * PAD - sum(widths)) / (columns.length - 1) : 0

  const boxes: FlowBox[] = []
  let left = columns.length > 1 ? PAD : (areaW - widths[0]) / 2
  inColumn.forEach((items, c) => {
    if (inGrid[c]) {
      const rows = Math.ceil(items.length / 2)
      const room = areaH - 2 * PAD
      const h = clamp((room + GRID_GAP_Y) / (rows + 0.5) - GRID_GAP_Y, GRID_MIN_H, SIZE.card.h)
      const pitch = h + GRID_GAP_Y
      const tall = rows * pitch - GRID_GAP_Y + pitch / 2
      // if not even the lowest cards fit, the whole grid shrinks
      const scale = Math.min(1, room / tall)
      const top = (areaH - tall * scale) / 2
      const w = (widths[c] - GRID_GAP_X) / 2
      // the front row is the one on the side the links go to: the right, except in the last column
      const frontRight = !(c === columns.length - 1 && c > 0)
      items.forEach((n, i) => {
        const front = i % 2 === 0
        const y = top + (Math.floor(i / 2) * pitch + (front ? 0 : pitch / 2)) * scale
        boxes.push({ id: n.id, kind: 'card', x: left + (front === frontRight ? w + GRID_GAP_X : 0), cy: y + (h * scale) / 2, w, h, scale, level: front ? 1 : 0 })
      })
      left += widths[c] + gap
      return
    }
    const sizes = items.map((n) => SIZE[kindOf(n)])
    const still = sum(sizes.filter((s) => !s.shrinks).map((s) => s.h))
    const loose = sum(sizes.filter((s) => s.shrinks).map((s) => s.h)) + GAP_Y * (items.length - 1)
    const fit = loose > 0 ? clamp((areaH - 2 * PAD - still) / loose, MIN_FIT, 1) : 1
    let y = (areaH - still - loose * fit) / 2
    items.forEach((n, i) => {
      const size = sizes[i]
      const scale = size.shrinks ? fit : 1
      const w = Math.min(size.w, widths[c])
      boxes.push({ id: n.id, kind: kindOf(n), x: left + (widths[c] - w) / 2, cy: y + (size.h * scale) / 2, w, h: size.h, scale })
      y += size.h * scale + GAP_Y * fit
    })
    left += widths[c] + gap
  })
  return { boxes, zoom }
}

/** Links between the same two nodes become parallel lanes. Returns how far each one is from the middle, in px. */
export function laneShifts(links: FlowLink[]): number[] {
  const groups = new Map<string, number[]>()
  links.forEach((l, i) => {
    const key = `${l.from}>${l.to}`
    groups.set(key, [...(groups.get(key) ?? []), i])
  })
  const shifts = links.map(() => 0)
  for (const members of groups.values()) members.forEach((index, k) => (shifts[index] = (k - (members.length - 1) / 2) * LANE))
  return shifts
}

/** The point on the border of the node where a link leaves or arrives. */
function anchor(box: FlowBox, spot: FlowSpot, side: 'left' | 'right', shift: number): FlowPoint {
  const w = box.w * spot.scale
  const h = box.h * spot.scale
  const out = side === 'right' ? 1 : -1
  if (box.kind === 'hub') {
    const r = w / 2
    const dy = clamp(shift, 6 - r, r - 6)
    return { x: spot.x + r + out * Math.sqrt(r * r - dy * dy), y: spot.cy + dy }
  }
  if (box.kind === 'dot') return { x: spot.x + w / 2 + out * 6 * spot.scale, y: spot.cy }
  return { x: side === 'right' ? spot.x + w : spot.x, y: spot.cy + clamp(shift, 10 - h / 2, h / 2 - 10) }
}

/** The S curve of a link, from the border of one node to the border of the other. */
export function linkCurve(from: FlowBox, fromSpot: FlowSpot, to: FlowBox, toSpot: FlowSpot, shift: number): FlowCurve {
  const forward = fromSpot.x + (from.w * fromSpot.scale) / 2 <= toSpot.x + (to.w * toSpot.scale) / 2
  const a = anchor(from, fromSpot, forward ? 'right' : 'left', shift)
  const b = anchor(to, toSpot, forward ? 'left' : 'right', shift)
  const mid = (a.x + b.x) / 2
  return { a, b, c1: { x: mid, y: a.y }, c2: { x: mid, y: b.y } }
}

/** The point of the curve at t, from 0 to 1. */
export function curveAt(c: FlowCurve, t: number): FlowPoint {
  const u = 1 - t
  const k = (p0: number, p1: number, p2: number, p3: number) => u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3
  return { x: k(c.a.x, c.c1.x, c.c2.x, c.b.x), y: k(c.a.y, c.c1.y, c.c2.y, c.b.y) }
}

/** How many dots move on a link: more dots for a higher rate, compared with the highest in the diagram. */
export function dotCount(link: FlowLink, maxRate: number): number {
  if (link.held || !link.rate || link.rate <= 0 || maxRate <= 0) return 0
  return clamp(Math.ceil((link.rate / maxRate) * MAX_DOTS), 1, MAX_DOTS)
}
