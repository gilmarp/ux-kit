// O desenho do FlowDiagram3D, com three.js. Este arquivo e o three só carregam quando o diagrama aparece.
import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, CubicBezierCurve3, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide,
  ExtrudeGeometry, Group, LinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, NearestFilter, PerspectiveCamera, PlaneGeometry,
  Raycaster, RepeatWrapping, RingGeometry, Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry,
  Vector2, Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three'
import { dotCount, flowLayout, laneShifts, linkCurve, type FlowBox, type FlowLink, type FlowLinkTone, type FlowNode } from './flowLayout'

/** As cores do tema, já lidas dos tokens e sem transparência. O three não entende var() nem color-mix. */
export type Flow3DPalette = Record<'paper' | 'ink' | 'ink2' | 'muted' | 'line' | 'lineStrong' | 'primary' | 'coral' | 'amber' | 'danger' | 'warning', string> & { font: string }

export type Flow3DInput = {
  nodes: FlowNode[]
  links: FlowLink[]
  width: number
  height: number
  palette: Flow3DPalette
  /** Sem animação: nada anda, nada pulsa, a câmera não balança e tudo troca de lugar de uma vez. */
  still: boolean
  clickable: boolean
  /** A câmera sobe e desce devagar, para o relevo aparecer. */
  sway: boolean
  /** Quanto a câmera olha de cima, em radianos. Zero é de frente. */
  tilt: number
}

export type Flow3DHandle = {
  update(input: Flow3DInput): void
  /** Destaca um nó, como o mouse faz. Serve para o foco do teclado. */
  setFocus(id: string | null): void
  /** Leva a câmera para perto de um nó, de lado. `inset` é a faixa da direita, em px, coberta pelo painel de detalhes. */
  setDetail(id: string | null, inset: number): void
  destroy(): void
}

const DEPTH = 10
const MARGIN = 28
// quanto a fileira da frente de uma grade fica suspensa
const RAISE = 20
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const col = (c: string) => new Color(c)

export function createFlow3D(el: HTMLDivElement, on: { click: (id: string) => void; away: () => void }): Flow3DHandle {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.shadowMap.enabled = true
  renderer.domElement.style.display = 'block'
  el.appendChild(renderer.domElement)

  const scene = new Scene()
  const camera = new PerspectiveCamera(18, 1, 10, 12000)
  const root = new Group()
  scene.add(root)
  scene.add(new AmbientLight(0xffffff, 2.5))
  const sun = new DirectionalLight(0xffffff, 1.1)
  sun.position.set(-260, 420, 700)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 6
  scene.add(sun)
  const floor = new Mesh(new PlaneGeometry(4000, 4000), new ShadowMaterial({ opacity: 0.16 }))
  floor.receiveShadow = true
  root.add(floor)

  const MAX_ANISO = renderer.capabilities.getMaxAnisotropy()
  let input: Flow3DInput | null = null
  let palette!: Flow3DPalette
  let size = { w: 1, h: 1 }
  let area = { w: 1, h: 1 }
  const toneColor = (tone: FlowLinkTone | undefined) => (tone === 'coral' ? palette.coral : tone === 'amber' ? palette.amber : tone === 'neutral' ? palette.muted : palette.primary)

  /* ---------- peças ---------- */

  /** Um plano com texto, desenhado num canvas 2D. O desenho usa px, com o zero no canto de cima. */
  function face(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Mesh {
    const k = 3
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(w * k)
    canvas.height = Math.ceil(h * k)
    const ctx = canvas.getContext('2d')!
    ctx.scale(k, k)
    ctx.textBaseline = 'middle'
    draw(ctx)
    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = MAX_ANISO
    tex.minFilter = LinearFilter
    tex.generateMipmaps = false
    return new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
  }

  function write(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, o: { size?: number; weight?: number; color?: string; align?: CanvasTextAlign; max?: number }) {
    ctx.font = `${o.weight ?? 500} ${o.size ?? 12}px ${palette.font}`
    ctx.fillStyle = o.color ?? palette.muted
    ctx.textAlign = o.align ?? 'left'
    let out = text
    if (o.max) while (out.length > 1 && ctx.measureText(out).width > o.max) out = out.slice(0, -2) + '…'
    ctx.fillText(out, x, y)
    return ctx.measureText(out).width
  }

  function roundRect(w: number, h: number, r: number): Shape {
    const s = new Shape()
    const y0 = -h / 2
    s.moveTo(r, y0)
    s.lineTo(w - r, y0)
    s.quadraticCurveTo(w, y0, w, y0 + r)
    s.lineTo(w, y0 + h - r)
    s.quadraticCurveTo(w, y0 + h, w - r, y0 + h)
    s.lineTo(r, y0 + h)
    s.quadraticCurveTo(0, y0 + h, 0, y0 + h - r)
    s.lineTo(0, y0 + r)
    s.quadraticCurveTo(0, y0, r, y0)
    return s
  }

  function slab(w: number, h: number, r: number, color: string): Mesh {
    const geo = new ExtrudeGeometry(roundRect(w, h, r), { depth: DEPTH - 2, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 2, curveSegments: 8 })
    geo.translate(0, 0, 1)
    const mesh = new Mesh(geo, new MeshLambertMaterial({ color: col(color) }))
    mesh.castShadow = true
    return mesh
  }

  const meas = document.createElement('canvas').getContext('2d')!
  function textWidth(text: string, size: number, weight: number) {
    meas.font = `${weight} ${size}px ${palette.font}`
    return meas.measureText(text).width
  }

  /**
   * Uma etiqueta com relevo: uma plaquinha deitada no plano do desenho, com sombra, como os cartões.
   * O centro dela é a origem. `fill` pinta a placa inteira; sem ele, a placa é da cor do papel com a borda em `edge`.
   */
  function tag(text: string, o: { fill?: string; edge?: string; ink: string; size?: number; max?: number }): Group {
    const size = o.size ?? 11
    const h = size + 8
    const w = Math.min(o.max ?? 400, textWidth(text, size, 700) + 18)
    const g = new Group()
    const geo = new ExtrudeGeometry(roundRect(w, h, h / 2), { depth: 3, bevelEnabled: false, curveSegments: 8 })
    geo.translate(-w / 2, 0, 0)
    const body = new Mesh(geo, new MeshLambertMaterial({ color: col(o.fill ?? palette.paper) }))
    body.castShadow = true
    g.add(body)
    const top = face(w, h, (ctx) => {
      if (o.edge) border(ctx, w, h, h / 2, o.edge, 1.5)
      write(ctx, text, w / 2, h / 2 + 0.5, { size, weight: 700, color: o.ink, align: 'center', max: w - 12 })
    })
    top.position.z = 3.3
    g.add(top)
    g.userData.w = w
    return g
  }

  const soft = (color: string, t = 0.8) => '#' + col(color).lerp(col(palette.paper), t).getHexString()

  /**
   * A etiqueta de uma ligação: uma plaquinha com um ponto da cor da ligação, o nome em cima e o detalhe
   * embaixo. O texto "Urgente, 2/s reservados" vira "Urgente" e "2/s reservados", e a placa fica curta.
   */
  function linkTag(text: string, tone: string): Group {
    const cut = text.indexOf(', ')
    const title = cut < 0 ? text : text.slice(0, cut)
    const sub = cut < 0 ? '' : text.slice(cut + 2)
    const h = sub ? 34 : 22
    const w = Math.max(textWidth(title, 12, 700) + 16, textWidth(sub, 10.5, 500)) + 22
    const g = new Group()
    const geo = new ExtrudeGeometry(roundRect(w, h, 10), { depth: 3, bevelEnabled: false, curveSegments: 8 })
    geo.translate(-w / 2, 0, 0)
    const body = new Mesh(geo, new MeshLambertMaterial({ color: col(soft(tone, 0.84)) }))
    body.castShadow = true
    g.add(body)
    const top = face(w, h, (ctx) => {
      border(ctx, w, h, 10, soft(tone, 0.35), 1.2)
      const y = sub ? 11.5 : h / 2 + 0.5
      ctx.fillStyle = tone
      ctx.beginPath()
      ctx.arc(14.5, y, 3.5, 0, Math.PI * 2)
      ctx.fill()
      write(ctx, title, 24, y, { size: 12, weight: 700, color: palette.ink })
      if (sub) write(ctx, sub, 11, 24.5, { size: 10.5, color: palette.ink2 })
    })
    top.position.z = 3.3
    g.add(top)
    g.userData.h = h
    return g
  }

  /** A borda da caixa, desenhada na face. */
  function border(ctx: CanvasRenderingContext2D, w: number, h: number, r: number, color: string, width = 1.5) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.roundRect(width / 2, width / 2, w - width, h - width, r)
    ctx.stroke()
  }

  type Built = { group: Group; sig: string; pulse?: Mesh }

  function build(n: FlowNode, box: FlowBox, hot: boolean): Built {
    const p = palette
    const g = new Group()
    const { w, h } = box
    const tone = n.tone === 'bad' ? p.coral : n.tone === 'warn' ? p.amber : null
    const edge = hot || n.active ? p.primary : (tone ?? p.lineStrong)
    const strong = n.tone === 'bad' ? p.danger : n.tone === 'warn' ? p.warning : p.ink
    let pulse: Mesh | undefined
    const top = (m: Mesh, z = DEPTH + 0.4) => {
      m.position.set(w / 2, 0, z)
      g.add(m)
    }

    if (box.kind === 'hub') {
      const r = w / 2
      const body = new Mesh(new CylinderGeometry(r, r, DEPTH + 6, 64), new MeshLambertMaterial({ color: col(p.paper) }))
      body.rotation.x = Math.PI / 2
      body.position.set(r, 0, (DEPTH + 6) / 2)
      body.castShadow = true
      g.add(body)
      const rim = new Mesh(new TorusGeometry(r - 2.5, 2.5, 12, 72), new MeshLambertMaterial({ color: col(edge) }))
      rim.position.set(r, 0, DEPTH + 6)
      g.add(rim)
      top(face(w, h, (ctx) => {
        write(ctx, n.title, r, r - (n.text ? 8 : 0), { size: 13, weight: 700, color: p.ink, align: 'center', max: w - 16 })
        if (n.text) write(ctx, n.text, r, r + 9, { size: 11, align: 'center', max: w - 16 })
      }), DEPTH + 6.4)
      if (n.active) {
        pulse = new Mesh(new RingGeometry(r, r + 5, 64), new MeshBasicMaterial({ color: col(p.primary), transparent: true, depthWrite: false }))
        pulse.position.set(r, 0, 0.6)
        g.add(pulse)
      }
    } else if (box.kind === 'dot') {
      const ball = new Mesh(new SphereGeometry(7, 24, 16), new MeshLambertMaterial({ color: col(p.primary) }))
      ball.position.set(w / 2, 5, 7)
      ball.castShadow = true
      g.add(ball)
      const label = face(120, 16, (ctx) => write(ctx, n.title, 60, 8, { size: 11, weight: 600, color: p.ink2, align: 'center', max: 116 }))
      label.position.set(w / 2, -12, 1)
      g.add(label)
    } else if (box.kind === 'meter') {
      g.add(slab(w, h, 18, p.paper))
      const frac = n.meter ? Math.max(0, Math.min(1, n.meter.value / n.meter.max)) : 0
      const R = 58
      const cy = -6
      const ring = (arc: number, tube: number, color: string, z: number) => {
        const m = new Mesh(new TorusGeometry(R, tube, 14, 96, arc), new MeshLambertMaterial({ color: col(color), side: DoubleSide }))
        // começa em cima e anda no sentido do relógio
        m.scale.x = -1
        m.rotation.z = -Math.PI / 2
        m.position.set(w / 2, cy, z)
        m.castShadow = true
        g.add(m)
      }
      ring(Math.PI * 2, 5, p.line, DEPTH + 3)
      if (frac > 0) ring(Math.PI * 2 * frac, 7, tone ?? p.primary, DEPTH + 6)
      if (n.meter?.markAt !== undefined) {
        const a = Math.PI / 2 - n.meter.markAt * Math.PI * 2
        const mark = new Mesh(new BoxGeometry(16, 2.5, 6), new MeshLambertMaterial({ color: col(p.ink2) }))
        mark.position.set(w / 2 + Math.cos(a) * R, cy + Math.sin(a) * R, DEPTH + 6)
        mark.rotation.z = a
        g.add(mark)
      }
      top(face(w, h, (ctx) => {
        border(ctx, w, h, 18, edge)
        write(ctx, n.title, 18, 24, { size: 13, weight: 700, color: p.ink, max: w - 36 })
        if (n.value) write(ctx, n.value, w / 2, h / 2 + 2, { size: 20, weight: 800, color: strong, align: 'center' })
        if (n.text) write(ctx, n.text, w / 2, h / 2 + 22, { size: 11, align: 'center', max: 2 * R - 24 })
        if (n.caption) write(ctx, n.caption, w / 2, h - 18, { size: 11, align: 'center', max: w - 24 })
      }))
    } else {
      // na grade o cartão é mais baixo: abaixo de 50px perde espaço entre as linhas, e abaixo de 34px fica com uma linha só
      const one = h < 34
      const r = Math.min(14, h / 2)
      const pad = one ? 10 : 14
      const yTop = h < 50 ? 13 : 19
      const yBot = h < 50 ? h - 10 : 36
      const fs = one ? 11 : 13
      g.add(slab(w, h, r, p.paper))
      const isQueue = box.kind === 'queue'
      if (isQueue) {
        const blocks = 12
        const gap = 3
        const bw = (w - 28 - gap * (blocks - 1)) / blocks
        const full = n.queue ? Math.round(Math.max(0, Math.min(1, n.queue.value / n.queue.max)) * blocks) : 0
        for (let i = 0; i < blocks; i++) {
          const on = i < full
          const tall = on ? 9 : 1.5
          const b = new Mesh(new BoxGeometry(bw, 7, tall), new MeshLambertMaterial({ color: col(on ? (tone ?? p.primary) : p.line) }))
          b.position.set(14 + bw / 2 + i * (bw + gap), -h / 2 + 13, DEPTH + tall / 2)
          b.castShadow = on
          g.add(b)
        }
      }
      if (n.badge) {
        const mark = tag(n.badge, { fill: tone ?? p.primary, ink: '#fff', size: 10 })
        const right = n.value ? textWidth(n.value, fs, 700) + 10 : 0
        mark.position.set(w - pad - right - mark.userData.w / 2, h / 2 - (h < 50 ? h / 2 : 18), DEPTH)
        g.add(mark)
      }
      top(face(w, h, (ctx) => {
        border(ctx, w, h, r, edge)
        const two = !isQueue && !one
        const right = n.value ? write(ctx, n.value, w - pad, isQueue ? 18 : two && n.caption ? yTop : h / 2, { size: fs, weight: 700, color: strong, align: 'right' }) + 10 : 0
        const under = two && n.caption ? write(ctx, n.caption, w - pad, yBot, { size: 10.5, align: 'right' }) + 8 : 0
        write(ctx, n.title, pad, isQueue ? 18 : two && n.text ? yTop : h / 2, { size: fs, weight: 700, color: p.ink, max: w - 2 * pad - right - (n.badge ? 80 : 0) })
        if (two && n.text) write(ctx, n.text, pad, yBot, { size: h < 50 ? 10.5 : 11.5, max: Math.max(30, w - 2 * pad - under) })
      }))
    }
    g.traverse((o) => {
      if (o instanceof Mesh && o !== pulse && o.geometry.type !== 'PlaneGeometry') o.userData.id = n.id
    })
    return { group: g, sig: '', pulse }
  }

  /* ---------- estado do desenho ---------- */

  type Spot = { x: number; cy: number; scale: number; opacity: number; lift: number; z: number }
  type Link = { link: FlowLink; shift: number; tube: Mesh; dots: Mesh[]; label?: Group; curve?: CubicBezierCurve3 }

  let boxes = new Map<string, FlowBox>()
  const built = new Map<string, Built>()
  const shown = new Map<string, Spot>()
  const target = new Map<string, Spot>()
  let links: Link[] = []
  let hot: string | null = null
  let focus: string | null = null
  // o nó aberto no painel de detalhes, e a largura do painel
  let detail: string | null = null
  let inset = 0
  let layoutZoom = 1
  let dirty = true
  const isHot = (id: string) => hot === id || focus === id || detail === id

  const dash = new DataTexture(new Uint8Array([255, 255, 255, 255, 0, 0, 0, 255]), 2, 1)
  dash.magFilter = dash.minFilter = NearestFilter
  dash.wrapS = RepeatWrapping
  dash.needsUpdate = true

  function dispose(o: Object3D) {
    o.traverse((c) => {
      if (!(c instanceof Mesh)) return
      c.geometry.dispose()
      const m = c.material as Material & { map?: { dispose(): void } | null; alphaMap?: { dispose(): void } | null }
      m.map?.dispose()
      m.alphaMap?.dispose()
      m.dispose()
    })
    o.removeFromParent()
  }

  function sync() {
    if (!input) return
    const layout = flowLayout(input.nodes, size.w, size.h)
    area = { w: size.w / layout.zoom, h: size.h / layout.zoom }
    root.scale.setScalar(layout.zoom)
    layoutZoom = layout.zoom
    boxes = new Map(layout.boxes.map((b) => [b.id, b]))
    for (const n of input.nodes) {
      const box = boxes.get(n.id)
      if (!box) continue
      const sig = JSON.stringify([n, box.w, box.h, box.kind, isHot(n.id), palette])
      const old = built.get(n.id)
      if (!old || old.sig !== sig) {
        if (old) dispose(old.group)
        const next = build(n, box, isHot(n.id))
        next.sig = sig
        built.set(n.id, next)
        root.add(next.group)
      }
      const goal: Spot = { x: box.x, cy: box.cy, scale: box.scale, opacity: n.idle ? 0.5 : 1, lift: isHot(n.id) ? 12 : 0, z: (box.level ?? 0) * RAISE }
      target.set(n.id, goal)
      // quem entra começa pequeno e apagado, no lugar certo
      if (!shown.has(n.id)) shown.set(n.id, input.still ? { ...goal } : { ...goal, scale: goal.scale * 0.6, opacity: 0 })
    }
    for (const id of built.keys()) if (!boxes.has(id)) target.set(id, { ...shown.get(id)!, opacity: 0, scale: shown.get(id)!.scale * 0.6 })

    for (const l of links) [l.tube, ...l.dots, ...(l.label ? [l.label] : [])].forEach(dispose)
    const shifts = laneShifts(input.links)
    const maxRate = Math.max(0, ...input.links.map((l) => l.rate ?? 0))
    links = input.links.flatMap((link, i) => {
      if (!boxes.has(link.from) || !boxes.has(link.to)) return []
      const weight = link.weight ?? 2
      const mat = new MeshLambertMaterial({ color: col(toneColor(link.tone)).lerp(col(palette.paper), link.held ? 0.35 : 0.5) })
      if (link.held) {
        mat.alphaMap = dash.clone()
        mat.alphaMap.needsUpdate = true
        mat.alphaTest = 0.5
      }
      const tube = new Mesh(undefined, mat)
      tube.castShadow = true
      root.add(tube)
      // os pontos são contas um pouco mais grossas que o cano
      const dots = Array.from({ length: dotCount(link, maxRate) }, () => {
        const tone = col(toneColor(link.tone))
        const d = new Mesh(new SphereGeometry(Math.max(3.2, weight / 2 + 1.8), 16, 12), new MeshLambertMaterial({ color: tone, emissive: tone, emissiveIntensity: 0.35 }))
        d.castShadow = true
        root.add(d)
        return d
      })
      let label: Group | undefined
      if (link.label) {
        label = linkTag(link.label, toneColor(link.tone))
        root.add(label)
      }
      return [{ link, shift: shifts[i], tube, dots, label }]
    })
    dirty = true
    if (detail && !boxes.has(detail)) detail = null
    setView()
  }

  function placeLinks() {
    for (const l of links) {
      const a = boxes.get(l.link.from)!
      const b = boxes.get(l.link.to)!
      const sa = shown.get(l.link.from)
      const sb = shown.get(l.link.to)
      if (!sa || !sb) continue
      const c = linkCurve(a, sa, b, sb, l.shift)
      const y = (v: number) => area.h / 2 - v
      const x = (v: number) => v - area.w / 2
      // cada ponta sai da altura do nó dela
      const za = sa.z + DEPTH / 2 + 1
      const zb = sb.z + DEPTH / 2 + 1
      l.curve = new CubicBezierCurve3(new Vector3(x(c.a.x), y(c.a.y), za), new Vector3(x(c.c1.x), y(c.c1.y), za), new Vector3(x(c.c2.x), y(c.c2.y), zb), new Vector3(x(c.b.x), y(c.b.y), zb))
      const weight = l.link.weight ?? 2
      l.tube.geometry.dispose()
      l.tube.geometry = new TubeGeometry(l.curve, 48, Math.max(1.8, weight / 2), 10)
      const mat = l.tube.material as MeshLambertMaterial
      if (mat.alphaMap) mat.alphaMap.repeat.set(l.curve.getLength() / Math.max(12, weight * 3), 1)
      if (l.label) {
        // ao lado do cano, sem cobrir: a de cima fica acima, a de baixo fica abaixo
        const mid = l.curve.getPoint(0.5)
        const out = l.shift > 0 ? -1 : 1
        l.label.position.set(mid.x, mid.y + out * (weight / 2 + l.label.userData.h / 2 + 5), Math.max(sa.z, sb.z) + DEPTH + 4)
      }
    }
  }

  /* ---------- câmera ---------- */

  // A câmera olha para um alvo, de uma distância. Com zoom 1, uma unidade da cena no alvo é 1px da tela.
  const pose = { tilt: 0, turn: 0, zoom: 1, tx: 0, ty: 0, tz: 0 }
  const goal = { ...pose }
  // o ângulo da vista geral: vem de `tilt` e muda quando a pessoa arrasta
  const view = { tilt: 0 }
  const probe = new PerspectiveCamera()

  /**
   * A distância e o centro em que todos os nós cabem na tela, com uma margem pequena, vistos deste ângulo.
   * `right` é a faixa da direita, em px, que fica de fora.
   */
  function fit(tilt: number, turn: number, right = 0) {
    const pts: Vector3[] = []
    for (const [id, box] of boxes) {
      const t = target.get(id)
      if (!t) continue
      const half = (box.h * t.scale) / 2
      for (const x of [t.x, t.x + box.w * t.scale])
        for (const y of [t.cy - half, t.cy + half])
          for (const z of [t.z, t.z + DEPTH + 16]) pts.push(new Vector3((x - area.w / 2) * layoutZoom, (area.h / 2 - y) * layoutZoom, z * layoutZoom))
    }
    const c = new Vector3()
    let zoom = 1
    if (!pts.length || size.w < 2 * MARGIN + right + 40) return { zoom, tx: 0, ty: 0, tz: 0 }
    probe.fov = camera.fov
    probe.aspect = camera.aspect
    probe.updateProjectionMatrix()
    const tan = Math.tan((camera.fov * Math.PI) / 360)
    const dir = new Vector3(Math.sin(turn) * Math.cos(tilt), -Math.sin(tilt), Math.cos(turn) * Math.cos(tilt))
    // a parte livre da tela, em coordenadas de -1 a 1
    const lo = -1 + (2 * MARGIN) / size.w
    const hi = 1 - (2 * (MARGIN + right)) / size.w
    const limY = 1 - (2 * MARGIN) / size.h
    const v = new Vector3()
    // a perspectiva não é uma conta direta: acerta o centro e a distância em poucas voltas
    for (let i = 0; i < 5; i++) {
      const d = (size.h / 2 / tan) * zoom
      probe.position.copy(c).addScaledVector(dir, d)
      probe.lookAt(c)
      probe.updateMatrixWorld()
      let x0 = Infinity
      let x1 = -Infinity
      let y0 = Infinity
      let y1 = -Infinity
      for (const p of pts) {
        v.copy(p).project(probe)
        x0 = Math.min(x0, v.x)
        x1 = Math.max(x1, v.x)
        y0 = Math.min(y0, v.y)
        y1 = Math.max(y1, v.y)
      }
      c.addScaledVector(v.setFromMatrixColumn(probe.matrixWorld, 0), ((x0 + x1) / 2 - (lo + hi) / 2) * d * tan * camera.aspect)
      c.addScaledVector(v.setFromMatrixColumn(probe.matrixWorld, 1), ((y0 + y1) / 2) * d * tan)
      zoom *= Math.max((x1 - x0) / (hi - lo), (y1 - y0) / 2 / limY)
    }
    return { zoom, tx: c.x, ty: c.y, tz: c.z }
  }

  /** Para onde a câmera vai: a vista geral, com tudo na tela, ou perto do nó aberto, de lado. */
  function setView() {
    const box = detail ? boxes.get(detail) : undefined
    if (!box) return Object.assign(goal, { tilt: view.tilt, turn: 0, ...fit(view.tilt, 0) })
    // A câmera vai para a esquerda e olha quase de frente: o lado do painel fica mais ao fundo. O nó
    // escolhido vai para o meio da parte livre, e o resto do diagrama pode sair da tela.
    const tilt = 0.1
    const turn = -0.65
    const all = fit(tilt, turn, inset)
    const zoom = all.zoom * 0.5
    const side = (inset / 2) * zoom
    const near = {
      tx: (box.x + (box.w * box.scale) / 2 - area.w / 2) * layoutZoom + Math.cos(turn) * side,
      ty: (area.h / 2 - box.cy) * layoutZoom,
      tz: (target.get(box.id)?.z ?? 0) * layoutZoom - Math.sin(turn) * side,
    }
    // puxa um pouco para o centro do diagrama, para sobrar contexto em volta
    const mix = (a: number, b: number) => a + (b - a) * 0.2
    Object.assign(goal, { tilt, turn, zoom, tx: mix(near.tx, all.tx), ty: mix(near.ty, all.ty), tz: mix(near.tz, all.tz) })
  }

  // A abertura: o diagrama aparece de frente, fica um instante assim e a câmera desce devagar até a inclinação.
  const INTRO_HOLD = 500
  const INTRO_MOVE = 2200
  let introAt = -1

  let sway = 0
  function placeCamera(now: number, dt: number) {
    const on = input?.sway && !input.still && !drag && now > introAt + INTRO_HOLD + INTRO_MOVE ? (detail ? 0.5 : 1) : 0
    sway += (on - sway) * (1 - Math.exp(-dt / 500))
    // o balanço só sobe e desce: se girasse para os lados, o desenho ficaria torto
    const tilt = pose.tilt + Math.sin(now / 5900) * 0.09 * sway
    const d = (size.h / 2 / Math.tan((camera.fov * Math.PI) / 360)) * pose.zoom
    camera.position.set(pose.tx + Math.sin(pose.turn) * Math.cos(tilt) * d, pose.ty - Math.sin(tilt) * d, pose.tz + Math.cos(pose.turn) * Math.cos(tilt) * d)
    camera.lookAt(pose.tx, pose.ty, pose.tz)
  }

  /* ---------- quadro a quadro ---------- */

  let raf = 0
  let last = performance.now()
  let visible = true
  const watcher = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => (visible = entries[entries.length - 1].isIntersecting))
  watcher?.observe(el)

  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(64, now - last)
    last = now
    // fora da tela não desenha
    if (!input || !visible) return
    const still = input.still
    const k = still ? 1 : 1 - Math.exp(-dt / 110)
    let moved = dirty
    for (const [id, b] of built) {
      const s = shown.get(id)!
      const t = target.get(id)!
      for (const key of ['x', 'cy', 'scale', 'opacity', 'lift', 'z'] as const) {
        const delta = t[key] - s[key]
        if (Math.abs(delta) > 0.002) {
          s[key] += delta * k
          if (key !== 'opacity' && key !== 'lift') moved = true
        } else s[key] = t[key]
      }
      if (!boxes.has(id) && s.opacity < 0.03) {
        dispose(b.group)
        built.delete(id)
        shown.delete(id)
        target.delete(id)
        continue
      }
      b.group.position.set(s.x - area.w / 2, area.h / 2 - s.cy, s.z + s.lift)
      b.group.scale.setScalar(s.scale)
      b.group.traverse((o) => {
        if (!(o instanceof Mesh) || o === b.pulse) return
        const m = o.material as Material
        const see = m instanceof MeshBasicMaterial || s.opacity < 0.995
        if (m.transparent !== see) {
          m.transparent = see
          m.needsUpdate = true
        }
        m.opacity = s.opacity
      })
      if (b.pulse) {
        const t01 = still ? 0.4 : (now / 1800) % 1
        b.pulse.scale.setScalar(1 + t01 * 0.45)
        ;(b.pulse.material as MeshBasicMaterial).opacity = (1 - t01) * 0.5
      }
    }
    if (moved) placeLinks()
    dirty = false
    for (const l of links) {
      if (!l.curve) continue
      l.dots.forEach((d, i) => d.position.copy(l.curve!.getPoint(((still ? 0.5 / l.dots.length : now / 2600) + i / l.dots.length) % 1)))
    }
    if (introAt < 0) introAt = now
    const since = now - introAt
    // parada no começo, depois mais lenta que o normal enquanto a abertura dura
    const ease = still ? 1 : since < INTRO_HOLD && !detail ? 0 : 1 - Math.exp(-dt / (since < INTRO_HOLD + INTRO_MOVE ? 520 : 160))
    for (const key of ['tilt', 'turn', 'zoom', 'tx', 'ty', 'tz'] as const) pose[key] += (goal[key] - pose[key]) * ease
    placeCamera(now, dt)
    renderer.render(scene, camera)
  }

  /* ---------- mouse ---------- */

  const ray = new Raycaster()
  const mouse = new Vector2()
  let drag: { x: number; y: number; far: boolean } | null = null

  function pick(e: PointerEvent): string | null {
    const r = el.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(mouse, camera)
    // Testa o retângulo de cada nó na altura de repouso. Se testasse o desenho, o nó que sobe ao passar o
    // mouse sairia de baixo do cursor e ficaria piscando.
    const { origin, direction } = ray.ray
    let best: string | null = null
    let nearest = Infinity
    for (const [id, box] of boxes) {
      const s = shown.get(id)
      if (!s) continue
      const t = ((s.z + DEPTH) * layoutZoom - origin.z) / direction.z
      if (t <= 0 || t >= nearest) continue
      const x = (origin.x + direction.x * t) / layoutZoom + area.w / 2
      const y = area.h / 2 - (origin.y + direction.y * t) / layoutZoom
      if (x < s.x || x > s.x + box.w * s.scale || Math.abs(y - s.cy) > (box.h * s.scale) / 2) continue
      best = id
      nearest = t
    }
    return best
  }

  function setHot(id: string | null) {
    if (id === hot) return
    hot = id
    el.style.cursor = id && input?.clickable && input.nodes.find((n) => n.id === id)?.clickable !== false ? 'pointer' : ''
    sync()
  }

  const onDown = (e: PointerEvent) => {
    drag = { x: e.clientX, y: e.clientY, far: false }
    // o arrasto com o mouse continua valendo fora do desenho; no toque, o dedo fica livre para rolar a página
    if (e.pointerType === 'mouse') {
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* ponteiro que não dá para prender */
      }
    }
  }
  const onMove = (e: PointerEvent) => {
    if (!drag) return setHot(pick(e))
    const dy = e.clientY - drag.y
    if (Math.abs(e.clientX - drag.x) + Math.abs(dy) > 4) drag.far = true
    // arrastar para cima e para baixo inclina a vista geral
    if (drag.far && e.pointerType === 'mouse' && !detail) {
      view.tilt = clamp(view.tilt + dy * 0.005, 0, 1.2)
      drag.x = e.clientX
      drag.y = e.clientY
      setView()
    }
  }
  const onUp = (e: PointerEvent) => {
    const wasClick = drag && !drag.far
    drag = null
    if (!wasClick || !input?.clickable) return
    const id = pick(e)
    if (id) on.click(id)
    else on.away()
  }
  const onCancel = () => (drag = null)
  const onLeave = () => !drag && setHot(null)
  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointercancel', onCancel)
  el.addEventListener('pointerleave', onLeave)

  raf = requestAnimationFrame(frame)

  return {
    update(next) {
      const first = !input
      if (first || input!.tilt !== next.tilt) view.tilt = next.tilt
      if (first || input!.width !== next.width || input!.height !== next.height) {
        size = { w: next.width, h: next.height }
        renderer.setSize(size.w, size.h)
        camera.aspect = size.w / size.h
        camera.updateProjectionMatrix()
        const s = sun.shadow.camera
        s.left = -size.w
        s.right = size.w
        s.top = size.h
        s.bottom = -size.h
        s.near = 10
        s.far = 3000
        s.updateProjectionMatrix()
      }
      input = next
      palette = next.palette
      // no modo escuro a sombra precisa ser mais forte para aparecer
      ;(floor.material as ShadowMaterial).opacity = col(palette.paper).getHSL({ h: 0, s: 0, l: 0 }).l < 0.4 ? 0.4 : 0.16
      sync()
      // no começo a câmera nasce de frente, com tudo enquadrado; sem animação, já nasce inclinada
      if (first) Object.assign(pose, next.still ? goal : { tilt: 0, turn: 0, ...fit(0, 0) })
    },
    setFocus(id) {
      if (id === focus) return
      focus = id
      sync()
    },
    setDetail(id, right) {
      if (id === detail && right === inset) return
      detail = id
      inset = right
      sync()
    },
    destroy() {
      cancelAnimationFrame(raf)
      watcher?.disconnect()
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
      el.removeEventListener('pointerleave', onLeave)
      el.style.cursor = ''
      for (const b of built.values()) dispose(b.group)
      for (const l of links) [l.tube, ...l.dots, ...(l.label ? [l.label] : [])].forEach(dispose)
      dispose(floor)
      dash.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
