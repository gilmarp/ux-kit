import { useEffect, useRef } from 'react'

export type GlobePoint = { id: string; lat: number; lon: number; kind?: 'hub' | 'dest' | 'delay' }
export type GlobeRoute = { from: string; to: string; status?: 'normal' | 'delay' | 'focus'; label?: string; progress?: number }

type Props = {
  points: GlobePoint[]
  routes: GlobeRoute[]
  /** centro inicial da vista */
  center?: { lat: number; lon: number }
  /** posição do globo dentro do cartão, de 0 a 1 */
  anchor?: { x: number; y: number }
}

/* Contornos bem simples dos continentes, em [lon, lat]. Servem só para saber onde pintar os pontos. */
const LAND: [number, number][][] = [
  [[-81, -5], [-78, 8], [-72, 12], [-62, 10], [-52, 5], [-50, 0], [-35, -6], [-39, -15], [-48, -26], [-57, -37], [-65, -45], [-68, -54], [-74, -50], [-72, -35], [-70, -18]],
  [[-168, 66], [-156, 71], [-125, 70], [-95, 72], [-80, 73], [-62, 60], [-55, 52], [-66, 45], [-75, 38], [-81, 30], [-80, 25], [-90, 29], [-97, 26], [-97, 18], [-88, 16], [-83, 9], [-78, 8], [-92, 15], [-105, 20], [-112, 30], [-124, 40], [-125, 49], [-135, 58], [-152, 58], [-165, 60]],
  [[-55, 60], [-42, 60], [-22, 70], [-20, 80], [-40, 83], [-60, 80], [-70, 77], [-52, 68]],
  [[-17, 15], [-16, 24], [-9, 32], [-5, 36], [10, 37], [20, 32], [32, 31], [35, 24], [43, 11], [51, 11], [41, -2], [40, -15], [35, -24], [28, -33], [19, -34], [13, -18], [12, -5], [9, 4], [-5, 5], [-12, 7]],
  [[-9, 37], [-9, 43], [-1, 44], [-4, 48], [3, 51], [8, 54], [10, 57], [5, 59], [8, 63], [15, 68], [26, 71], [40, 67], [60, 69], [60, 55], [50, 46], [40, 47], [36, 45], [28, 41], [23, 37], [20, 40], [13, 45], [16, 39], [12, 44], [3, 43], [0, 39], [-5, 36]],
  [[-5, 50], [1, 51], [0, 54], [-2, 58], [-6, 57], [-4, 53]],
  [[60, 69], [75, 73], [105, 77], [140, 73], [170, 70], [180, 66], [170, 60], [160, 53], [142, 54], [135, 44], [128, 38], [122, 31], [120, 23], [109, 19], [106, 9], [100, 13], [99, 7], [103, 1], [98, 8], [94, 17], [90, 22], [80, 15], [77, 8], [72, 20], [67, 24], [57, 25], [52, 17], [44, 12], [40, 20], [34, 28], [36, 36], [28, 41], [40, 47], [50, 46], [60, 55]],
  [[114, -22], [122, -17], [131, -12], [137, -16], [142, -11], [146, -19], [153, -27], [150, -37], [140, -38], [131, -32], [118, -35], [114, -30]],
  [[130, 32], [136, 34], [141, 37], [142, 44], [140, 42], [135, 35]],
  [[95, 5], [105, -5], [115, -8], [120, -3], [117, 4], [110, 0], [104, -2]],
  [[132, -2], [141, -3], [150, -7], [141, -9], [134, -5]],
  [[44, -16], [50, -14], [48, -25], [44, -23]],
]

function inside(lon: number, lat: number, poly: [number, number][]) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

type V3 = [number, number, number]
const RAD = Math.PI / 180
const vec = (lat: number, lon: number): V3 => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)]

let landCache: V3[] | null = null
function landDots() {
  if (landCache) return landCache
  const out: V3[] = []
  for (let lat = -56; lat <= 80; lat += 2.5) {
    const step = 2.5 / Math.max(Math.cos(lat * RAD), 0.3)
    for (let lon = -180; lon < 180; lon += step) {
      if (LAND.some((p) => inside(lon, lat, p))) out.push(vec(lat, lon))
    }
  }
  landCache = out
  return out
}

/** Globo pontilhado em canvas, com rotas em arco e aviões. Arraste para girar. */
export function Globe({ points, routes, center = { lat: 8, lon: -38 }, anchor = { x: 0.62, y: 0.54 } }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = wrap.current!
    const cv = canvas.current!
    const ctx = cv.getContext('2d')!
    const dots = landDots()
    const byId = new Map(points.map((p) => [p.id, p]))
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let w = 0
    let h = 0
    let yaw = center.lon
    let pitch = center.lat
    let drag: { x: number; y: number; yaw: number; pitch: number } | null = null
    let raf = 0
    const t0 = performance.now()

    const resize = () => {
      const r = el.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = r.width
      h = r.height
      cv.width = w * dpr
      cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const rot = (v: V3, y: number, p: number): V3 => {
      const cy = Math.cos(-y * RAD)
      const sy = Math.sin(-y * RAD)
      const x = v[0] * cy + v[2] * sy
      const z0 = -v[0] * sy + v[2] * cy
      const cp = Math.cos(p * RAD)
      const sp = Math.sin(p * RAD)
      return [x, v[1] * cp - z0 * sp, v[1] * sp + z0 * cp]
    }

    // cores do tema, lidas dos tokens (o canvas não entende var())
    const readPal = () => {
      const cs = getComputedStyle(cv)
      const rgb = (name: string, fallback: string) => {
        const hex = cs.getPropertyValue(name).trim() || fallback
        const n = parseInt(hex.slice(1), 16)
        return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
      }
      return {
        c200: rgb('--bz-primary-200', '#c1eae0'),
        c300: rgb('--bz-primary-300', '#93dacb'),
        c600: rgb('--bz-primary-600', '#1a8a7e'),
        c800: rgb('--bz-primary-800', '#0f524f'),
        c900: rgb('--bz-primary-900', '#0a3a3a'),
        ink: rgb('--bz-ink', '#0f2a2e'),
      }
    }
    let pal = readPal()
    let palAt = 0

    const draw = (now: number) => {
      if (now - palAt > 400) {
        pal = readPal()
        palAt = now
      }
      const t = (now - t0) / 1000
      const sway = still || drag ? 0 : Math.sin(t / 7) * 9
      const Y = yaw + sway
      const P = pitch
      const cx = w * anchor.x
      const cy = h * anchor.y
      const R = Math.min(h * 0.4, w * 0.28)
      const px = (v: V3): [number, number] => [cx + v[0] * R, cy - v[1] * R]

      ctx.clearRect(0, 0, w, h)

      // brilho e corpo da esfera
      const glow = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.25)
      glow.addColorStop(0, `rgba(${pal.c300},.22)`)
      glow.addColorStop(1, `rgba(${pal.c300},0)`)
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2)
      ctx.fill()

      const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.1, cx, cy, R)
      body.addColorStop(0, `rgba(${pal.c300},.38)`)
      body.addColorStop(0.6, `rgba(${pal.c600},.22)`)
      body.addColorStop(1, `rgba(${pal.c900},.35)`)
      ctx.fillStyle = body
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = `rgba(${pal.c200},.35)`
      ctx.lineWidth = 1.2
      ctx.stroke()

      // continentes
      for (const d of dots) {
        const v = rot(d, Y, P)
        if (v[2] <= 0.02) continue
        const [x, y] = px(v)
        ctx.fillStyle = `rgba(${pal.c200},${0.2 + v[2] * 0.75})`
        ctx.beginPath()
        ctx.arc(x, y, 0.8 + v[2] * 1.2, 0, Math.PI * 2)
        ctx.fill()
      }

      // rotas
      const planes: { x: number; y: number; ang: number; focus: boolean; delay: boolean; label?: string }[] = []
      for (const r of routes) {
        const a = byId.get(r.from)
        const b = byId.get(r.to)
        if (!a || !b) continue
        const va = vec(a.lat, a.lon)
        const vb = vec(b.lat, b.lon)
        const om = Math.acos(Math.max(-1, Math.min(1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])))
        const lift = 0.1 + om * 0.16
        const N = 48
        const path: ([number, number] | null)[] = []
        for (let i = 0; i <= N; i++) {
          const k = i / N
          const s0 = Math.sin((1 - k) * om) / Math.sin(om)
          const s1 = Math.sin(k * om) / Math.sin(om)
          const m = 1 + Math.sin(Math.PI * k) * lift
          const v = rot([(va[0] * s0 + vb[0] * s1) * m, (va[1] * s0 + vb[1] * s1) * m, (va[2] * s0 + vb[2] * s1) * m], Y, P)
          path.push(v[2] > 0 || Math.hypot(v[0], v[1]) > 1 ? px(v) : null)
        }
        const focus = r.status === 'focus'
        const delay = r.status === 'delay'
        ctx.lineWidth = focus ? 2.4 : 1.1
        ctx.strokeStyle = focus ? '#f4cd6a' : delay ? 'rgba(244,140,115,.95)' : 'rgba(255,255,255,.55)'
        ctx.shadowColor = focus ? 'rgba(244,205,106,.9)' : 'transparent'
        ctx.shadowBlur = focus ? 10 : 0
        ctx.setLineDash(focus || delay ? [] : [3, 4])
        ctx.beginPath()
        let pen = false
        for (const p of path) {
          if (!p) {
            pen = false
            continue
          }
          if (pen) ctx.lineTo(p[0], p[1])
          else ctx.moveTo(p[0], p[1])
          pen = true
        }
        ctx.stroke()
        ctx.shadowBlur = 0
        ctx.setLineDash([])

        const base = r.progress ?? 0.5
        const prog = focus && !still ? (base + t * 0.012) % 1 : base
        const i = Math.min(N - 1, Math.max(1, Math.round(prog * N)))
        const p0 = path[i - 1]
        const p1 = path[i]
        if (p0 && p1) planes.push({ x: p1[0], y: p1[1], ang: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), focus, delay, label: r.label })
      }

      // aeroportos
      ctx.font = '700 10px Urbanist Variable, Urbanist, sans-serif'
      ctx.textBaseline = 'middle'
      for (const p of points) {
        const v = rot(vec(p.lat, p.lon), Y, P)
        if (v[2] <= 0) continue
        const [x, y] = px(v)
        if (p.kind === 'hub') {
          ctx.fillStyle = 'rgba(255,255,255,.22)'
          ctx.beginPath()
          ctx.arc(x, y, 9 + (still ? 0 : Math.sin(t * 2) * 2), 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#fff'
          ctx.beginPath()
          ctx.arc(x, y, 4, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.fillStyle = `rgb(${pal.c800})`
          ctx.strokeStyle = p.kind === 'delay' ? '#f48c73' : '#fff'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.arc(x, y, 3.2, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
        }
        ctx.fillStyle = `rgba(255,255,255,${p.kind === 'hub' ? 1 : 0.85})`
        ctx.fillText(p.id, x + 8, y + 1)
      }

      // aviões
      for (const p of planes) {
        ctx.save()
        ctx.translate(p.x, p.y)
        if (p.focus && p.label) {
          ctx.font = '800 10px Urbanist Variable, Urbanist, sans-serif'
          const tw = ctx.measureText(p.label).width + 16
          ctx.fillStyle = '#fff'
          ctx.beginPath()
          ctx.roundRect(-tw / 2, -27, tw, 18, 9)
          ctx.fill()
          ctx.fillStyle = `rgb(${pal.ink})`
          ctx.textAlign = 'center'
          ctx.fillText(p.label, 0, -17.5)
        }
        ctx.rotate(p.ang)
        const s = p.focus ? 1.5 : 1
        ctx.fillStyle = p.focus ? '#f4cd6a' : p.delay ? '#f48c73' : '#fff'
        ctx.beginPath()
        ctx.moveTo(6 * s, 0)
        ctx.lineTo(-1 * s, 1.2 * s)
        ctx.lineTo(-3 * s, 5.5 * s)
        ctx.lineTo(-4.5 * s, 5.5 * s)
        ctx.lineTo(-3 * s, 1 * s)
        ctx.lineTo(-5 * s, 0.8 * s)
        ctx.lineTo(-6 * s, 2.4 * s)
        ctx.lineTo(-6.6 * s, 0)
        ctx.lineTo(-6 * s, -2.4 * s)
        ctx.lineTo(-5 * s, -0.8 * s)
        ctx.lineTo(-3 * s, -1 * s)
        ctx.lineTo(-4.5 * s, -5.5 * s)
        ctx.lineTo(-3 * s, -5.5 * s)
        ctx.lineTo(-1 * s, -1.2 * s)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }

      if (!still) raf = requestAnimationFrame(draw)
    }

    const redraw = () => {
      if (still) draw(performance.now())
    }
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, yaw, pitch }
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      yaw = drag.yaw - (e.clientX - drag.x) * 0.35
      pitch = Math.max(-60, Math.min(60, drag.pitch + (e.clientY - drag.y) * 0.3))
      redraw()
    }
    const up = () => {
      drag = null
    }

    const ro = new ResizeObserver(() => {
      resize()
      redraw()
    })
    ro.observe(el)
    // redesenha quando o tema da página muda
    const mo = new MutationObserver(redraw)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bz-theme'] })
    resize()
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      mo.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [points, routes, center.lat, center.lon, anchor.x, anchor.y])

  return (
    <div className="bz-globe" ref={wrap} aria-label="Globo com as rotas da malha. Arraste para girar.">
      <canvas ref={canvas} />
    </div>
  )
}
