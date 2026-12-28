import { useText } from './i18n'
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Plane } from 'lucide-react'
import { Delta } from './components'
import { useKeepOnScreen } from './floating'

/** Measures the width of the element, so the SVG draws in real pixels. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

type Pt = [number, number]

/* ---------- Chart tooltip ---------- */
type TipRow = { color?: string; label?: string; value: string }

/** Small box that shows above the point or the bar under the mouse. */
function ChartTip({ x, y, w, title, rows }: { x: number; y: number; w: number; title?: ReactNode; rows: TipRow[] }) {
  const ref = useKeepOnScreen()
  return (
    <div ref={ref} className="bz-charttip" role="status" style={{ left: Math.max(64, Math.min(w - 64, x)), top: Math.max(0, y) }}>
      {title && <b>{title}</b>}
      {rows.map((r, i) => (
        <span key={i}>
          {r.color && <i style={{ background: r.color }} />}
          {r.label && <em>{r.label}</em>}
          <strong>{r.value}</strong>
        </span>
      ))}
    </div>
  )
}

/** Keeps the index under the mouse. `pick` gets the x inside the chart and returns the index, or null. */
function useHover(pick: (x: number) => number | null) {
  const [hov, setHov] = useState<number | null>(null)
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => setHov(pick(e.clientX - e.currentTarget.getBoundingClientRect().left))
  const onPointerLeave = () => setHov(null)
  return [hov, { onPointerMove, onPointerDown: onPointerMove, onPointerLeave }] as const
}

function smooth(pts: Pt[]) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  const t = 0.18
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    d += ` C${p1[0] + (p2[0] - p0[0]) * t},${p1[1] + (p2[1] - p0[1]) * t} ${p2[0] - (p3[0] - p1[0]) * t},${
      p2[1] - (p3[1] - p1[1]) * t
    } ${p2[0]},${p2[1]}`
  }
  return d
}

/* ---------- X axis labels ---------- */
type Anchor = 'start' | 'middle' | 'end'

/**
 * Picks which X axis labels fit in the width. Returns the index and the alignment of each one.
 * When all of them fit, it returns all of them, centered on the point.
 */
function fitLabels(labels: string[], x: (i: number) => number, bold?: number): Map<number, Anchor> {
  const n = labels.length
  const out = new Map<number, Anchor>()
  const longest = labels.reduce((m, l) => Math.max(m, l.length), 0)
  // width of a label, taken from the longest text, with some room
  const lw = longest * 6.5 + 12
  const gap = n > 1 ? x(1) - x(0) : Infinity
  const step = Math.max(1, Math.ceil(lw / gap))
  if (step === 1) {
    labels.forEach((l, i) => l && out.set(i, 'middle'))
    return out
  }
  // the first one starts at the point and the last one ends at it, so they are not cut at the edge
  const anchorOf = (i: number): Anchor => (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle')
  const span = (i: number): [number, number] => {
    const a = anchorOf(i)
    return a === 'start' ? [x(i), x(i) + lw] : a === 'end' ? [x(i) - lw, x(i)] : [x(i) - lw / 2, x(i) + lw / 2]
  }
  const taken: [number, number][] = []
  const tryAdd = (i: number) => {
    if (i < 0 || i >= n || !labels[i] || out.has(i)) return
    const [l, r] = span(i)
    if (taken.some(([tl, tr]) => l < tr && r > tl)) return
    taken.push([l, r])
    out.set(i, anchorOf(i))
  }
  // the highlighted label always goes in, then the last one, then the others at a fixed step
  if (bold != null) tryAdd(bold)
  tryAdd(n - 1)
  for (let i = 0; i < n; i += step) tryAdd(i)
  return out
}

/* ---------- Area / line chart ---------- */
export type ChartSeries = {
  id: string
  /** Name shown in the tooltip. Without it the series is left out of the tooltip. */
  name?: string
  data: (number | null)[]
  variant?: 'solid' | 'dashed' | 'forecast'
  area?: boolean
  dots?: boolean
  endDot?: boolean
}

type AreaChartProps = {
  series: ChartSeries[]
  labels: string[]
  height?: number
  max: number
  ticks?: number
  format?: (v: number) => string
  /** index where the forecast range starts */
  forecastFrom?: number
  forecastLabel?: string
  boldLabel?: number
}

export function AreaChart({
  series,
  labels,
  height = 220,
  max,
  ticks = 4,
  format: formatProp,
  forecastFrom,
  forecastLabel,
  boldLabel,
}: AreaChartProps) {
  const { locale } = useText()
  const format = formatProp ?? ((v: number) => v.toLocaleString(locale))
  const [ref, w] = useWidth<HTMLDivElement>()
  const gid = useId().replace(/:/g, '')
  const pl = 44
  const pr = 14
  const pt = 12
  const pb = 28
  const n = labels.length
  const x = (i: number) => pl + (i * (w - pl - pr)) / (n - 1)
  const y = (v: number) => pt + (1 - v / max) * (height - pt - pb)
  const base = height - pb
  const colorOf = (s: ChartSeries) => (s.variant === 'forecast' ? '#e0aa2e' : s.variant === 'dashed' ? '#9db0b3' : 'var(--bz-primary-text)')
  const [hov, hover] = useHover((px) => (n > 1 && px >= pl - 8 && px <= w - pr + 8 ? Math.max(0, Math.min(n - 1, Math.round(((px - pl) / (w - pl - pr)) * (n - 1)))) : null))
  const live = hov == null ? [] : series.filter((s) => s.name && s.data[hov] != null)
  // with many points only some labels are drawn, the tooltip still has the label of each point
  const shown = w > 0 ? fitLabels(labels, x, boldLabel) : new Map<number, Anchor>()

  return (
    <div className="bz-chart" ref={ref} style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" {...hover}>
          <defs>
            <linearGradient id={`a${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--bz-primary-500)" stopOpacity="0.28" />
              <stop offset="1" stopColor="var(--bz-primary-500)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {Array.from({ length: ticks + 1 }, (_, i) => {
            const v = (max / ticks) * i
            return (
              <g key={i}>
                <line x1={pl} x2={w - pr} y1={y(v)} y2={y(v)} stroke="color-mix(in srgb, var(--bz-ink) 7%, transparent)" strokeDasharray={i ? '3 4' : undefined} />
                <text x={pl - 10} y={y(v) + 4} textAnchor="end">
                  {format(v)}
                </text>
              </g>
            )
          })}
          {forecastFrom != null && (
            <g className="bz-chart__fade">
              <rect x={x(forecastFrom)} y={pt} width={w - pr - x(forecastFrom)} height={base - pt} fill="var(--bz-amber-soft)" opacity="0.55" rx="6" />
              {forecastLabel && (
                <text x={(x(forecastFrom) + w - pr) / 2} y={base - 10} textAnchor="middle" style={{ fill: '#b98a1c' }}>
                  {forecastLabel}
                </text>
              )}
            </g>
          )}
          {labels.map((l, i) =>
            shown.has(i) ? (
              <text key={i} x={x(i)} y={height - 6} textAnchor={shown.get(i)} style={i === boldLabel ? { fill: 'var(--bz-ink)', fontWeight: 800 } : undefined}>
                {l}
              </text>
            ) : null,
          )}
          {series.map((s) => {
            const pts: Pt[] = []
            s.data.forEach((v, i) => v != null && pts.push([x(i), y(v)]))
            if (pts.length < 2) return null
            const d = smooth(pts)
            const last = pts[pts.length - 1]
            const color = colorOf(s)
            return (
              <g key={s.id}>
                {s.area && <path className="bz-chart__fade" d={`${d} L${last[0]},${base} L${pts[0][0]},${base} Z`} fill={`url(#a${gid})`} />}
                {s.variant === 'solid' || !s.variant ? (
                  <path className="bz-chart__draw" pathLength={1} d={d} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
                ) : (
                  <path className="bz-chart__fade" d={d} fill="none" stroke={color} strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" />
                )}
                <g className="bz-chart__fade">
                  {s.dots && pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="var(--bz-paper)" stroke={color} strokeWidth="2" />)}
                  {s.endDot && <circle cx={last[0]} cy={last[1]} r="5" fill="var(--bz-paper)" stroke={color} strokeWidth="2.5" />}
                </g>
              </g>
            )
          })}
          {hov != null && live.length > 0 && (
            <g pointerEvents="none">
              <line x1={x(hov)} x2={x(hov)} y1={pt} y2={base} stroke="color-mix(in srgb, var(--bz-ink) 30%, transparent)" strokeDasharray="3 4" />
              {live.map((s) => (
                <circle key={s.id} cx={x(hov)} cy={y(s.data[hov] as number)} r="5" fill="var(--bz-paper)" stroke={colorOf(s)} strokeWidth="2.5" />
              ))}
            </g>
          )}
        </svg>
      )}
      {hov != null && live.length > 0 && (
        <ChartTip
          x={x(hov)}
          y={Math.min(...live.map((s) => y(s.data[hov] as number))) - 12}
          w={w}
          title={labels[hov] || undefined}
          rows={live.map((s) => ({ color: colorOf(s), label: s.name, value: format(s.data[hov] as number) }))}
        />
      )}
    </div>
  )
}

/* ---------- Mini line ---------- */
export function Sparkline({ data, width = 96, height = 36 }: { data: number[]; width?: number; height?: number }) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const pts: Pt[] = data.map((v, i) => [4 + (i * (width - 10)) / (data.length - 1), height - 5 - ((v - min) / (max - min || 1)) * (height - 10)])
  const d = smooth(pts)
  const last = pts[pts.length - 1]
  return (
    <svg width={width} height={height} aria-hidden>
      <path d={`${d} L${last[0]},${height} L${pts[0][0]},${height} Z`} fill="color-mix(in srgb, var(--bz-primary-500) 10%, transparent)" />
      <path d={d} fill="none" stroke="var(--bz-primary-text)" strokeWidth="2" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill="var(--bz-paper)" stroke="var(--bz-primary-text)" strokeWidth="2" />
    </svg>
  )
}

/* ---------- Arc gauge ---------- */
export type GaugeSlice = { label: string; value: number; color: string }

export function Gauge({ slices, label, value }: { slices: GaugeSlice[]; label: string; value: string }) {
  const W = 260
  const R = 104
  const cx = W / 2
  const cy = 124
  const total = slices.reduce((a, s) => a + s.value, 0)
  const gap = 2.4
  let angle = 180
  const arcs = slices.map((s) => {
    const sweep = (s.value / total) * (180 - gap * (slices.length - 1))
    const a0 = angle
    const a1 = angle + sweep
    angle = a1 + gap
    const p = (a: number): Pt => [cx + R * Math.cos((a * Math.PI) / 180), cy + R * Math.sin((a * Math.PI) / 180)]
    const [x0, y0] = p(a0)
    const [x1, y1] = p(a1)
    return { d: `M${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1}`, color: s.color, key: s.label }
  })
  return (
    <div className="bz-gauge">
      <svg viewBox={`0 0 ${W} 134`} width="100%" role="img">
        {arcs.map((a, i) => (
          <path
            key={a.key}
            className="bz-chart__fade"
            style={{ animationDelay: `${i * 90}ms` }}
            d={a.d}
            fill="none"
            stroke={a.color}
            strokeWidth="30"
          />
        ))}
      </svg>
      <div className="bz-gauge__center">
        <div className="bz-gauge__label">{label}</div>
        <div className="bz-gauge__value">{value}</div>
      </div>
    </div>
  )
}

/* ---------- Bars ---------- */
export type BarDatum = { label: string; value: number; muted?: boolean }

export function BarChart({
  data,
  height = 200,
  max,
  ticks = 4,
  format: formatProp,
  highlight,
}: {
  data: BarDatum[]
  height?: number
  max?: number
  ticks?: number
  format?: (value: number) => string
  /** Index of the highlighted bar, which gets its value on top. */
  highlight?: number
}) {
  const { locale } = useText()
  const format = formatProp ?? ((v: number) => v.toLocaleString(locale))
  const [ref, w] = useWidth<HTMLDivElement>()
  const gid = useId().replace(/:/g, '')
  const pl = 44
  const pr = 8
  const pt = 22
  const pb = 28
  const top = max ?? Math.max(...data.map((d) => d.value)) * 1.1
  const slot = (w - pl - pr) / data.length
  const bw = Math.min(34, slot * 0.56)
  const base = height - pb
  const y = (v: number) => pt + (1 - v / top) * (base - pt)
  const [hov, hover] = useHover((px) => (px >= pl && px < w - pr && slot > 0 ? Math.min(data.length - 1, Math.floor((px - pl) / slot)) : null))

  return (
    <div className="bz-chart" ref={ref} style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" {...hover}>
          <defs>
            <linearGradient id={`b${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--bz-primary-500)" />
              <stop offset="1" stopColor="var(--bz-primary-700)" />
            </linearGradient>
          </defs>
          {Array.from({ length: ticks + 1 }, (_, i) => {
            const v = (top / ticks) * i
            return (
              <g key={i}>
                <line x1={pl} x2={w - pr} y1={y(v)} y2={y(v)} stroke="color-mix(in srgb, var(--bz-ink) 7%, transparent)" strokeDasharray={i ? '3 4' : undefined} />
                <text x={pl - 10} y={y(v) + 4} textAnchor="end">
                  {format(Math.round(v))}
                </text>
              </g>
            )
          })}
          {data.map((d, i) => {
            const x = pl + slot * i + (slot - bw) / 2
            const h = Math.max(2, base - y(d.value))
            const on = i === highlight
            return (
              <g key={d.label}>
                <rect
                  className="bz-chart__bar"
                  opacity={hov != null && hov !== i ? 0.55 : 1}
                  style={{ animationDelay: `${i * 40}ms`, transformOrigin: `0 ${base}px` }}
                  x={x}
                  y={base - h}
                  width={bw}
                  height={h}
                  rx={Math.min(8, bw / 2)}
                  fill={d.muted ? 'var(--bz-primary-200)' : on || highlight == null ? `url(#b${gid})` : 'var(--bz-primary-300)'}
                />
                {on && (
                  <text className="bz-chart__fade" x={x + bw / 2} y={base - h - 8} textAnchor="middle" style={{ fill: 'var(--bz-ink)', fontWeight: 800 }}>
                    {format(d.value)}
                  </text>
                )}
                <text x={x + bw / 2} y={height - 6} textAnchor="middle" style={on ? { fill: 'var(--bz-ink)', fontWeight: 800 } : undefined}>
                  {d.label}
                </text>
              </g>
            )
          })}
        </svg>
      )}
      {hov != null && hov !== highlight && data[hov] && (
        <ChartTip x={pl + slot * hov + slot / 2} y={y(data[hov].value) - 10} w={w} title={data[hov].label} rows={[{ value: format(data[hov].value) }]} />
      )}
    </div>
  )
}

/* ---------- Stacked bars ---------- */
export type StackSeries = { name: string; color?: string }
export type StackDatum = { label: string; values: number[] }

const STACK_COLORS = ['var(--bz-primary-700)', 'var(--bz-primary-400)', 'var(--bz-amber)', 'var(--bz-coral)', 'var(--bz-primary-200)']

/** Color of each StackedBarChart series, to build the legend with Legend. */
export const stackColor = (series: StackSeries[], i: number) => series[i]?.color ?? STACK_COLORS[i % STACK_COLORS.length]

/** Bars where each series sits on top of the one before. The tooltip shows the parts and the total. */
export function StackedBarChart({
  data,
  series,
  height = 220,
  max,
  ticks = 4,
  format: formatProp,
}: {
  data: StackDatum[]
  /** One entry for each position of `values`, from bottom to top. */
  series: StackSeries[]
  height?: number
  max?: number
  ticks?: number
  format?: (value: number) => string
}) {
  const { t, locale } = useText()
  const format = formatProp ?? ((v: number) => v.toLocaleString(locale))
  const [ref, w] = useWidth<HTMLDivElement>()
  const pl = 44
  const pr = 8
  const pt = 12
  const pb = 28
  const sum = (d: StackDatum) => d.values.reduce((a, b) => a + b, 0)
  const top = max ?? Math.max(1, ...data.map(sum)) * 1.08
  const slot = data.length ? (w - pl - pr) / data.length : 0
  const bw = Math.min(38, slot * 0.58)
  const base = height - pb
  const y = (v: number) => pt + (1 - v / top) * (base - pt)
  const [hov, hover] = useHover((px) => (px >= pl && px < w - pr && slot > 0 ? Math.min(data.length - 1, Math.floor((px - pl) / slot)) : null))
  const hd = hov != null ? data[hov] : null

  return (
    <div className="bz-chart" ref={ref} style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" {...hover}>
          {Array.from({ length: ticks + 1 }, (_, i) => {
            const v = (top / ticks) * i
            return (
              <g key={i}>
                <line x1={pl} x2={w - pr} y1={y(v)} y2={y(v)} stroke="color-mix(in srgb, var(--bz-ink) 7%, transparent)" strokeDasharray={i ? '3 4' : undefined} />
                <text x={pl - 10} y={y(v) + 4} textAnchor="end">
                  {format(Math.round(v))}
                </text>
              </g>
            )
          })}
          {data.map((d, i) => {
            const x = pl + slot * i + (slot - bw) / 2
            let acc = 0
            return (
              <g key={d.label} className="bz-chart__bar" opacity={hov != null && hov !== i ? 0.55 : 1} style={{ animationDelay: `${i * 40}ms`, transformOrigin: `0 ${base}px` }}>
                {d.values.map((v, k) => {
                  const y0 = y(acc)
                  acc += v
                  const y1 = y(acc)
                  // 1.5px of room so the parts do not touch
                  return v > 0 ? <rect key={k} className="bz-stack__part" x={x} y={y1 + (k < d.values.length - 1 ? 1.5 : 0)} width={bw} height={Math.max(1, y0 - y1 - (k < d.values.length - 1 ? 1.5 : 0))} rx={3} fill={stackColor(series, k)} /> : null
                })}
                <text x={x + bw / 2} y={height - 6} textAnchor="middle">
                  {d.label}
                </text>
              </g>
            )
          })}
        </svg>
      )}
      {hov != null && hd && (
        <ChartTip
          x={pl + slot * hov + slot / 2}
          y={y(sum(hd)) - 10}
          w={w}
          title={hd.label}
          rows={[...hd.values.map((v, k) => ({ color: stackColor(series, k), label: series[k]?.name, value: format(v) })).reverse(), { label: t.total, value: format(sum(hd)) }]}
        />
      )}
    </div>
  )
}

/* ---------- Donut ---------- */
export function Donut({ slices, label, value, size = 168, stroke = 22 }: { slices: GaugeSlice[]; label?: string; value?: string; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const total = slices.reduce((a, s) => a + s.value, 0)
  const gap = slices.length > 1 ? 5 : 0
  let offset = 0
  return (
    <div className="bz-donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} role="img">
        {slices.map((s, i) => {
          const len = (s.value / total) * c
          const dash = Math.max(0, len - gap)
          const el = (
            <circle
              key={s.label}
              className="bz-chart__fade"
              style={{ animationDelay: `${i * 90}ms` }}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-offset}
            />
          )
          offset += len
          return el
        })}
      </svg>
      {(label || value) && (
        <div className="bz-donut__center">
          {label && <span>{label}</span>}
          {value && <b>{value}</b>}
        </div>
      )}
    </div>
  )
}

/* ---------- Heat map ---------- */
export type HeatRow = { label: string; values: number[] }

function heatColor(v: number): [string, string] {
  if (v >= 100) return ['var(--bz-coral)', '#fff']
  if (v >= 95) return ['var(--bz-heat-7)', 'var(--bz-heat-on-top)']
  if (v >= 90) return ['var(--bz-heat-6)', 'var(--bz-heat-on-top)']
  if (v >= 85) return ['var(--bz-heat-5)', '#fff']
  if (v >= 80) return ['var(--bz-heat-4)', 'var(--bz-heat-on-3)']
  if (v >= 75) return ['var(--bz-heat-3)', 'var(--bz-heat-on-3)']
  if (v >= 70) return ['var(--bz-primary-edge)', 'var(--bz-primary-text)']
  return ['var(--bz-primary-soft)', 'var(--bz-ink-2)']
}

export const HEAT_SCALE = [65, 72, 78, 83, 92, 97, 100].map((v) => heatColor(v)[0])

export function HeatGrid({ cols, rows, fullLabel }: { cols: { top: string; bottom: string }[]; rows: HeatRow[]; fullLabel?: string }) {
  const { t } = useText()
  return (
    <div className="bz-heat" style={{ gridTemplateColumns: `auto repeat(${cols.length}, minmax(0, 1fr))` }}>
      <span />
      {cols.map((c, i) => (
        <span key={i} className="bz-heat__col">
          {c.top}
          <br />
          {c.bottom}
        </span>
      ))}
      {rows.map((r) => [
        <span key={r.label} className="bz-heat__row">
          {r.label}
        </span>,
        ...r.values.map((v, i) => {
          const [bg, fg] = heatColor(v)
          return (
            <span key={`${r.label}${i}`} className="bz-heat__cell" style={{ background: bg, color: fg }} title={`${r.label}, ${cols[i].bottom}: ${v}%`}>
              {v >= 100 ? (fullLabel ?? t.full) : v}
            </span>
          )
        }),
      ])}
    </div>
  )
}

/* ---------- Route bars ---------- */
export type RouteRow = { code: string; city: string; value: number; display: string; delta: number }

export function RouteBars({ rows, max }: { rows: RouteRow[]; max: number }) {
  return (
    <div className="bz-routes">
      {rows.map((r, i) => (
        <div key={r.code} className="bz-route">
          <div className="bz-route__name">
            <b>{r.code}</b>
            <span>{r.city}</span>
          </div>
          <div className="bz-route__track">
            <div className="bz-route__fill" style={{ width: `${(r.value / max) * 100}%`, animationDelay: `${i * 60}ms` }}>
              <span className="bz-route__knob">
                <Plane size={11} fill="currentColor" style={{ transform: 'rotate(45deg)' }} />
              </span>
            </div>
          </div>
          <div className="bz-route__value">{r.display}</div>
          <div className="bz-route__delta">
            <Delta value={r.delta} plain />
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------- Seat map ---------- */
function rand(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export function SeatMap({ cols = 30, boarded, checked, free }: { cols?: number; boarded: number; checked: number; free: number }) {
  const { t } = useText()
  const rnd = rand(7)
  const total = boarded + checked + free
  const seat = () => {
    const r = rnd() * total
    return r < boarded ? 'boarded' : r < boarded + checked ? 'checked' : 'free'
  }
  // service aisles: some columns stay empty, to look like the plan of the plane
  const gaps = new Set([5, 6, 17])
  const row = (k: number) => (
    <div key={k} className="bz-seatmap__row" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {Array.from({ length: cols }, (_, c) => (
        <span key={c} className={`bz-seat bz-seat--${gaps.has(c) ? 'gap' : seat()}`} />
      ))}
    </div>
  )
  return (
    <div className="bz-seatmap" role="img" aria-label={t.seats(boarded, checked, free)}>
      <svg className="bz-seatmap__tail" width="22" height="50" viewBox="0 0 22 50">
        <path d="M22 18 4 2v18l-4 5 4 5v18l18-16z" fill="currentColor" />
      </svg>
      <div className="bz-seatmap__body">
        {[0, 1, 2].map(row)}
        <div className="bz-seatmap__aisle" />
        {[3, 4, 5].map(row)}
      </div>
      <svg className="bz-seatmap__nose" width="18" height="50" viewBox="0 0 18 50">
        <path d="M0 6c11 3 18 11 18 19S11 41 0 44z" fill="currentColor" />
      </svg>
    </div>
  )
}

/* ---------- Barcode ---------- */
export function Barcode({ value }: { value: string }) {
  const { t } = useText()
  const rnd = rand([...value].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100000)
  const bars = Array.from({ length: 78 }, (_, i) => ({ w: 1 + Math.floor(rnd() * 3), on: i % 2 === 0 }))
  return (
    <div className="bz-barcode" role="img" aria-label={t.code(value)}>
      {bars.map((b, i) => (
        <i key={i} style={{ flex: b.w, opacity: b.on ? 1 : 0 }} />
      ))}
    </div>
  )
}

/* ---------- Skyline: 3D bars with past, now and forecast ---------- */
export type SkylineBar = {
  value: number
  /** Name of the bar in the tooltip, for example the hour. */
  label?: string
  /** Expected value. When it is higher than the value, it becomes a dashed outline above the bar. */
  expected?: number
  /** Paints the top of the bar in coral. */
  alert?: boolean
  /** Bar still in progress, drawn with a hatch pattern. */
  live?: boolean
}

export function SkylineChart({
  data,
  now,
  nowLabel,
  ticks = [],
  callout,
  height = 320,
  max,
  format: formatProp,
}: {
  data: SkylineBar[]
  /** Position of now, in number of bars. It can have decimals, for example 22.1. What comes after it is forecast. */
  now: number
  nowLabel?: ReactNode
  ticks?: { at: number; label: string }[]
  /** Tag attached to the top of a bar. */
  callout?: { index: number; label: ReactNode }
  height?: number
  max?: number
  format?: (value: number) => string
}) {
  const { t, locale } = useText()
  const format = formatProp ?? ((v: number) => v.toLocaleString(locale))
  const [ref, w] = useWidth<HTMLDivElement>()
  const gid = useId().replace(/:/g, '')
  const n = data.length
  const pl = 6
  const pt = 78
  const base = height - 30
  // Each bar is a box: front, top and side. The side goes dx to the right and dy up.
  const slot = n ? (w - pl - 10) / (n + 0.9) : 0
  const bw = slot * 0.84
  const dx = slot * 0.9
  const dy = dx * 0.52
  const top = max ?? Math.max(...data.map((d) => Math.max(d.value, d.expected ?? 0))) * 1.04
  const hOf = (v: number) => Math.max(3, (v / top) * (base - pt - dy))
  const xOf = (i: number) => pl + i * slot
  const xNow = xOf(now)
  const lastPast = Math.max(0, Math.min(n, Math.ceil(now)))

  const faces = (x: number, h: number) => {
    const y = base - h
    return {
      top: `${x},${y} ${x + dx},${y - dy} ${x + bw + dx},${y - dy} ${x + bw},${y}`,
      side: `${x + bw},${y} ${x + bw + dx},${y - dy} ${x + bw + dx},${base - dy} ${x + bw},${base}`,
      y,
    }
  }

  const tip = callout && data[callout.index] ? { x: xOf(callout.index) + bw / 2 + dx / 2, y: base - hOf(data[callout.index].value) - dy / 2 } : null
  const tipLeft = !!tip && tip.x < 240
  // The tag goes up until it is above the bars next to it, so it does not cover any.
  let callTop = 0
  if (tip && callout) {
    const span = Math.ceil(250 / slot)
    const from = tipLeft ? callout.index : callout.index - span
    const near = data.slice(Math.max(0, from), Math.max(0, from) + span + 1).filter((_, k) => Math.max(0, from) + k < now)
    const tallest = Math.max(data[callout.index].value, ...near.map((d) => d.value))
    callTop = base - hOf(tallest) - dy - 40
  }
  const nowFlip = xNow > w - 150
  const [hov, hover] = useHover((px) => (slot > 0 && px >= pl && px < pl + n * slot + dx ? Math.min(n - 1, Math.floor((px - pl) / slot)) : null))
  const hd = hov != null ? data[hov] : null

  return (
    <div className="bz-chart bz-sky" ref={ref} style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" {...hover}>
          <defs>
            <linearGradient id={`sf${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--bz-paper)" />
              <stop offset="1" stopColor="var(--bz-sky-face)" />
            </linearGradient>
            <linearGradient id={`ss${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="color-mix(in srgb, var(--bz-primary-400), var(--bz-primary-300) 30%)" />
              <stop offset="1" stopColor="color-mix(in srgb, var(--bz-primary-300), var(--bz-primary-200) 45%)" />
            </linearGradient>
            <pattern id={`sh${gid}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="5" stroke="var(--bz-primary-600)" strokeWidth="1.3" opacity="0.6" />
            </pattern>
            <filter id={`sb${gid}`} x="-20%" y="-200%" width="140%" height="500%">
              <feGaussianBlur stdDeviation="9" />
            </filter>
          </defs>

          {lastPast > 0 && (
            <rect className="bz-chart__fade" x={pl + 8} y={base - 4} width={Math.max(0, xOf(lastPast) - pl + dx - 8)} height={12} rx={6} fill="var(--bz-primary-700)" opacity="0.22" filter={`url(#sb${gid})`} />
          )}
          <line x1={0} x2={w} y1={base} y2={base} stroke="color-mix(in srgb, var(--bz-ink) 16%, transparent)" />

          {data.map((d, i) => {
            const x = xOf(i)
            const future = i >= now
            const h = hOf(d.value)
            const f = faces(x, h)

            if (future) {
              return (
                <g key={i} className="bz-chart__fade bz-sky__ghost">
                  <polygon points={f.side} />
                  <rect x={x} y={f.y} width={bw} height={h} />
                  <polygon points={f.top} />
                </g>
              )
            }

            const ghost = d.expected != null && d.expected > d.value ? faces(x, hOf(d.expected)) : null
            return (
              <g key={i}>
                {ghost && (
                  <g className="bz-chart__fade bz-sky__ghost bz-sky__ghost--over">
                    <polygon points={ghost.side} />
                    <rect x={x} y={ghost.y} width={bw} height={hOf(d.expected ?? 0)} />
                    <polygon points={ghost.top} />
                  </g>
                )}
                <g className="bz-chart__bar bz-sky__box" style={{ animationDelay: `${i * 22}ms`, transformOrigin: `0 ${base}px` }}>
                  <polygon points={f.side} fill={`url(#ss${gid})`} />
                  <rect x={x} y={f.y} width={bw} height={h} fill={d.live ? 'var(--bz-paper)' : `url(#sf${gid})`} />
                  {d.live && <rect x={x} y={f.y} width={bw} height={h} fill={`url(#sh${gid})`} />}
                  <polygon points={f.top} fill={d.alert ? 'var(--bz-coral)' : 'var(--bz-paper)'} />
                </g>
              </g>
            )
          })}

          {ticks.map((t) => (
            <text key={t.at} x={xOf(t.at) + bw / 2} y={height - 8} textAnchor="middle" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {t.label}
            </text>
          ))}

          <line className="bz-chart__fade" x1={xNow} x2={xNow} y1={nowLabel ? 30 : pt - 20} y2={base} stroke="var(--bz-digit)" strokeWidth="1.5" strokeDasharray="3 4" />
          <circle className="bz-chart__fade" cx={xNow} cy={base} r="3.5" fill="var(--bz-paper)" stroke="var(--bz-digit)" strokeWidth="2" />
          {tip && (
            <line className="bz-chart__fade" x1={tip.x + (tipLeft ? 12 : -12)} y1={callTop + 30} x2={tip.x} y2={tip.y - 2} stroke="color-mix(in srgb, var(--bz-ink) 45%, transparent)" />
          )}
        </svg>
      )}

      {hov != null && hd && (
        <ChartTip
          x={xOf(hov) + bw / 2 + dx / 2}
          y={base - hOf(Math.max(hd.value, hd.expected ?? 0)) - dy - 10}
          w={w}
          title={hd.label}
          rows={[{ value: format(hd.value) }, ...(hd.expected != null ? [{ label: t.expected, value: format(hd.expected) }] : [])]}
        />
      )}
      {w > 0 && nowLabel && (
        <div className="bz-sky__now" style={{ left: xNow, transform: nowFlip ? 'translateX(calc(-100% + 16px))' : 'translateX(-16px)' }}>
          <i />
          {nowLabel}
        </div>
      )}
      {w > 0 && tip && callout && (
        <div className="bz-sky__call" style={{ left: tip.x, top: callTop, transform: tipLeft ? 'translateX(-4px)' : 'translateX(calc(-100% + 4px))' }}>
          <i />
          {callout.label}
        </div>
      )}
    </div>
  )
}
