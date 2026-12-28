import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './components'
import { useKeepOnScreen } from './floating'
import { useText } from './i18n'
import { bandsOf, dotsFor, loadZones, offsetLabel, offsetOrStd, useMinute, zoneAtIn, zoneCity, zoneIndex, zoneOffsets, zonesIfLoaded, type Dots, type ZoneData } from './timezones'

export { zoneAt, zoneCoords } from './timezones'

/**
 * A place with a name on the map. Pass the time zone, the latitude and longitude, or both.
 * With only `zone` the pin is at the city of the time zone. With only `lat` and `lon` the pin is at the place and the
 * time zone comes from the map grid. With both, the pin is at the place and the given time zone is used.
 */
export type TimeZoneMarker = { id: string; label: string; tone?: 'default' | 'warn'; zone?: string; lat?: number; lon?: number }
/** The marker with its time zone already found, as it comes in the click and in the tooltip. */
export type TimeZonePlaced = TimeZoneMarker & { zone: string }
export type TimeZoneBand = { offsetMinutes: number; label: string }

type Props = {
  /** Chosen IANA time zone. Its band is highlighted and a pin goes on the city. */
  value?: string
  /** Gets the IANA time zone of the clicked point. At sea they are the nautical ones, like Etc/GMT+5. */
  onChange?: (zone: string) => void
  /** Pins with a label: at the city of the time zone, or at the `lat` and `lon` of each one. Pins of the same time zone that are close become one. */
  markers?: TimeZoneMarker[]
  /** Click on a pin. Gets the first marker and all the markers of the pin. Without this, the click picks the time zone of the pin. */
  onMarkerClick?: (marker: TimeZonePlaced, group: TimeZonePlaced[]) => void
  /** Moment used for the offsets and for the time in the tooltip. Without it the current time is used, updated every minute. */
  now?: Date
  /** Content of the tooltip. `zone` is the time zone under the pointer (or the one that Enter picks). */
  renderTip?: (band: TimeZoneBand, markers: TimeZonePlaced[], zone: string | undefined) => ReactNode
  'aria-label'?: string
  className?: string
}

type Pin = { zone: number; x: number; y: number; markers: TimeZonePlaced[] }
type Spot = { marker: TimeZonePlaced; zone: number; lat: number; lon: number }
type Hover = { zone: number; pin: number | null; x: number; y: number }
type Box = { pin: number; x0: number; y0: number; x1: number; y1: number }

// smallest distance between dots, in px; the grid step goes up until it fits
const MIN_GAP = 3.6
const STEPS = [1, 2, 3, 4, 6]
const PIN_HIT = 9
// markers of the same time zone closer than this, in px, become one pin
const PIN_JOIN = 12

function stepFor(width: number, cols: number) {
  return STEPS.find((s) => (width / cols) * s >= MIN_GAP) ?? STEPS[STEPS.length - 1]
}

/** Flat dotted world map to pick the time zone. The bands follow the daylight saving time of today. */
export function TimeZoneMap({ value, onChange, markers, onMarkerClick, now, renderTip, className, 'aria-label': ariaLabel }: Props) {
  const { t, locale } = useText()
  const id = useId()
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const boxes = useRef<Box[]>([])
  const [data, setData] = useState<ZoneData | null>(zonesIfLoaded)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [themeTick, setThemeTick] = useState(0)
  const [hover, setHover] = useState<Hover | null>(null)
  const [active, setActive] = useState<number | null>(null)
  const [keyTip, setKeyTip] = useState(false)
  const minute = useMinute(now)
  const at = useMemo(() => new Date(minute), [minute])

  useEffect(() => {
    if (data) return
    let live = true
    loadZones().then((d) => live && setData(d))
    return () => {
      live = false
    }
  }, [data])

  useEffect(() => {
    const el = wrap.current!
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      setSize((s) => (s.w === width && s.h === height ? s : { w: width, h: height }))
    })
    ro.observe(el)
    const mo = new MutationObserver(() => setThemeTick((n) => n + 1))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bz-theme', 'data-bz-mode'] })
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [])

  const offsets = useMemo(() => (data ? zoneOffsets(data, at) : null), [data, at])
  const valueIdx = data ? zoneIndex(data, value) : undefined
  const valueOff = value ? offsetOrStd(data, value, at, offsets ?? undefined) : undefined

  // Each marker with its time zone and place already found. What cannot go on the map is left out.
  const spots: Spot[] = useMemo(() => {
    if (!data) return []
    return (markers ?? []).flatMap((m) => {
      const here = m.lat !== undefined && m.lon !== undefined ? { lat: m.lat, lon: m.lon } : undefined
      const zone = zoneIndex(data, m.zone) ?? (here ? zoneIndex(data, zoneAtIn(data, here.lat, here.lon)) : undefined)
      const place = here ?? (zone !== undefined ? data.coords[zone] : undefined)
      if (zone === undefined || !place) return []
      return [{ marker: { ...m, zone: m.zone ?? data.names[zone] }, zone, ...place }]
    })
  }, [data, markers])
  const placed = useMemo(() => spots.map((s) => s.marker), [spots])

  const markerOff = useMemo(() => {
    const m = new Map<string, number | undefined>()
    for (const k of placed) m.set(k.id, offsetOrStd(data, k.zone, at, offsets ?? undefined))
    return m
  }, [placed, data, at, offsets])

  const bands = useMemo(() => {
    if (!data || !offsets) return []
    const prefer = [valueIdx, ...spots.map((s) => s.zone)]
    return bandsOf(data, offsets, prefer)
  }, [data, offsets, valueIdx, spots])

  const { w, h } = size
  const dots: Dots | null = useMemo(() => (data && w > 0 ? dotsFor(data, stepFor(w, data.cols)) : null), [data, w])

  // position in px of a latitude and longitude
  const project = (lat: number, lon: number) => (data ? { x: ((lon + 180) / 360) * w, y: ((data.top - lat) / data.rows) * h } : { x: 0, y: 0 })
  const inMap = (lat: number) => !!data && lat <= data.top && lat >= data.top - data.rows

  const pins: Pin[] = useMemo(() => {
    if (!data || !w) return []
    const out: Pin[] = []
    for (const s of spots) {
      if (!inMap(s.lat)) continue
      const at = project(s.lat, s.lon)
      const near = out.find((p) => p.zone === s.zone && Math.hypot(p.x - at.x, p.y - at.y) <= PIN_JOIN)
      if (near) near.markers.push(s.marker)
      else out.push({ zone: s.zone, ...at, markers: [s.marker] })
    }
    return out
  }, [data, spots, w, h])

  const valuePin = useMemo(() => {
    const c = data && valueIdx !== undefined ? data.coords[valueIdx] : undefined
    return c && inMap(c.lat) ? project(c.lat, c.lon) : null
  }, [data, valueIdx, w, h])

  const hoverOff = hover && offsets ? offsets[hover.zone] : active !== null && keyTip ? active : null

  /* ---------- drawing ---------- */
  useEffect(() => {
    const cv = canvas.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx || !data || !dots || !offsets || !w || !h) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)

    const cs = getComputedStyle(cv)
    const rgb = (name: string, fallback: string) => {
      const hex = cs.getPropertyValue(name).trim() || fallback
      const n = parseInt(hex.slice(1), 16)
      return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
    }
    const c300 = rgb('--bz-primary-300', '#93dacb')
    const c400 = rgb('--bz-primary-400', '#5cc4b2')
    const c500 = rgb('--bz-primary-500', '#2ba695')
    const c600 = rgb('--bz-primary-600', '#1a8a7e')
    const c700 = rgb('--bz-primary-700', '#136e68')
    const c800 = rgb('--bz-primary-800', '#0f524f')
    const c900 = rgb('--bz-primary-900', '#0a3a3a')
    const ink = rgb('--bz-ink', '#0f2a2e')
    const dark = document.documentElement.dataset.bzMode === 'dark'
    const hub = dark ? '241,192,79' : '227,162,26'
    const col = dark
      ? { land: 'rgba(255,255,255,.26)', sea: `rgba(${c300},.09)`, hotLand: `rgba(${c300},.95)`, hotSea: `rgba(${c400},.55)`, pin: '255,255,255', edge: `rgb(${c900})`, text: 'rgba(255,255,255,.95)', textEdge: `rgba(${c900},.9)` }
      : { land: `rgba(${c800},.3)`, sea: `rgba(${c600},.11)`, hotLand: `rgba(${c500},.95)`, hotSea: `rgba(${c500},.5)`, pin: c700, edge: '#fff', text: `rgba(${ink},.95)`, textEdge: 'rgba(255,255,255,.92)' }

    // the layer of dots, done again only when something here changes
    const layer = document.createElement('canvas')
    layer.width = cv.width
    layer.height = cv.height
    const lc = layer.getContext('2d')!
    lc.setTransform(dpr, 0, 0, dpr, 0, 0)
    const gap = w / dots.cols
    const r = gap * 0.27
    const paths = { land: new Path2D(), sea: new Path2D(), hotLand: new Path2D(), hotSea: new Path2D(), valLand: new Path2D(), valSea: new Path2D() }
    for (let R = 0; R < dots.rows; R++) {
      const y = ((R + 0.5) / dots.rows) * h
      for (let C = 0; C < dots.cols; C++) {
        const k = R * dots.cols + C
        const x = ((C + 0.5) / dots.cols) * w
        const off = offsets[dots.zone[k]]
        const isLand = dots.land[k] === 1
        const val = off === valueOff
        const hot = off === hoverOff
        const p = val ? (isLand ? paths.valLand : paths.valSea) : hot ? (isLand ? paths.hotLand : paths.hotSea) : isLand ? paths.land : paths.sea
        const rr = isLand ? (val || hot ? r * 1.18 : r) : r * (val || hot ? 0.9 : 0.72)
        p.moveTo(x + rr, y)
        p.arc(x, y, rr, 0, Math.PI * 2)
      }
    }
    const valHot = valueOff !== undefined && valueOff === hoverOff
    lc.fillStyle = col.sea
    lc.fill(paths.sea)
    lc.fillStyle = col.land
    lc.fill(paths.land)
    lc.fillStyle = col.hotSea
    lc.fill(paths.hotSea)
    lc.fillStyle = col.hotLand
    lc.fill(paths.hotLand)
    lc.fillStyle = `rgba(${hub},${valHot ? 0.45 : 0.3})`
    lc.fill(paths.valSea)
    lc.fillStyle = `rgba(${hub},${valHot ? 1 : 0.92})`
    lc.fill(paths.valLand)

    // labels of the pins: at the right, at the left, or only the pin when it does not fit
    ctx.font = '700 11px Urbanist Variable, Urbanist, sans-serif'
    const taken: Box[] = []
    const labels = pins.map((p, i) => {
      const text = p.markers.length > 1 ? `${p.markers[0].label} +${p.markers.length - 1}` : p.markers[0].label
      const tw = ctx.measureText(text).width
      for (const side of [1, -1]) {
        const x0 = side > 0 ? p.x + 8 : p.x - 8 - tw
        const box = { pin: i, x0: x0 - 2, y0: p.y - 8, x1: x0 + tw + 2, y1: p.y + 8 }
        if (box.x0 < 0 || box.x1 > w || box.y0 < 0 || box.y1 > h) continue
        if (taken.some((b) => b.x0 < box.x1 && box.x0 < b.x1 && b.y0 < box.y1 && box.y0 < b.y1)) continue
        taken.push(box)
        return { text, x: x0, side }
      }
      return null
    })
    boxes.current = taken

    let raf = 0
    const t0 = performance.now()
    const paint = (now: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, cv.width, cv.height)
      ctx.drawImage(layer, 0, 0)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      if (valuePin) {
        const { x, y } = valuePin
        if (!still) {
          const beat = ((now - t0) / 2400) % 1
          ctx.strokeStyle = `rgba(${hub},${0.85 * (1 - beat)})`
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.arc(x, y, 6 + beat * 14, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.fillStyle = `rgba(${hub},.3)`
        ctx.beginPath()
        ctx.arc(x, y, 9, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = `rgb(${hub})`
        ctx.strokeStyle = col.edge
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(x, y, 4.6, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }

      ctx.font = '700 11px Urbanist Variable, Urbanist, sans-serif'
      ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'
      pins.forEach((p, i) => {
        const warn = p.markers.some((m) => m.tone === 'warn')
        const hot = hover?.pin === i
        ctx.fillStyle = warn ? 'rgb(239,127,104)' : `rgb(${col.pin})`
        ctx.strokeStyle = col.edge
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(p.x, p.y, hot ? 4.8 : 3.8, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        const l = labels[i]
        if (!l) return
        ctx.textAlign = 'left'
        ctx.lineWidth = 3.5
        ctx.strokeStyle = col.textEdge
        ctx.strokeText(l.text, l.x, p.y + 0.5)
        ctx.fillStyle = col.text
        ctx.fillText(l.text, l.x, p.y + 0.5)
      })

      if (valuePin && !still) raf = requestAnimationFrame(paint)
    }
    paint(performance.now())
    if (valuePin && !still) raf = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(raf)
  }, [data, dots, offsets, w, h, hoverOff, valueOff, valuePin, pins, hover?.pin, themeTick])

  /* ---------- pointer ---------- */
  const hit = (clientX: number, clientY: number): Omit<Hover, 'x' | 'y'> | null => {
    if (!data || !dots || !wrap.current) return null
    const rect = wrap.current.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    let best = -1
    let dist = PIN_HIT
    pins.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - y)
      if (d <= dist) {
        dist = d
        best = i
      }
    })
    if (best < 0) best = boxes.current.find((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1)?.pin ?? -1
    if (best >= 0) return { zone: pins[best].zone, pin: best }
    const C = Math.max(0, Math.min(dots.cols - 1, Math.floor((x / w) * dots.cols)))
    const R = Math.max(0, Math.min(dots.rows - 1, Math.floor((y / h) * dots.rows)))
    return { zone: dots.zone[R * dots.cols + C], pin: null }
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const got = hit(e.clientX, e.clientY)
    setKeyTip(false)
    setHover(got ? { ...got, x: e.clientX, y: e.clientY } : null)
  }

  const onClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const got = hit(e.clientX, e.clientY)
    if (!got || !data) return
    if (got.pin !== null) {
      const group = pins[got.pin].markers
      if (onMarkerClick) onMarkerClick(group[0], group)
      else onChange?.(group[0].zone)
      return
    }
    onChange?.(data.names[got.zone])
  }

  /* ---------- keyboard ---------- */
  const startBand = () => {
    if (valueOff !== undefined && bands.some((b) => b.offset === valueOff)) return valueOff
    const local = offsetOrStd(data, Intl.DateTimeFormat().resolvedOptions().timeZone, at)
    return bands.find((b) => b.offset === local)?.offset ?? bands.find((b) => b.offset === 0)?.offset ?? bands[0]?.offset ?? null
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!bands.length) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      setHover(null)
      setKeyTip(true)
      const cur = active ?? startBand()
      const i = bands.findIndex((b) => b.offset === cur)
      if (!keyTip && i >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        // the first arrow key only shows the band that has the focus
        setActive(cur)
        return
      }
      const n = bands.length
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (Math.max(0, i) + (e.key === 'ArrowRight' ? 1 : -1) + n) % n
      setActive(bands[next].offset)
    } else if ((e.key === 'Enter' || e.key === ' ') && active !== null) {
      e.preventDefault()
      const band = bands.find((b) => b.offset === active)
      if (!band || !data) return
      onChange?.(value && valueOff === active ? value : data.names[band.zone])
    }
  }

  /* ---------- tooltip ---------- */
  const tipBand = hover && offsets ? offsets[hover.zone] : keyTip && active !== null ? active : null
  let tip: { x: number; y: number; zone: string | undefined; list: TimeZonePlaced[] } | null = null
  if (tipBand !== null && data && wrap.current) {
    if (hover) {
      const list = hover.pin !== null ? pins[hover.pin].markers : placed.filter((m) => markerOff.get(m.id) === tipBand)
      tip = { x: hover.x, y: hover.y, zone: data.names[hover.zone], list }
    } else {
      const band = bands.find((b) => b.offset === tipBand)
      if (band) {
        const zone = value && valueOff === tipBand ? value : data.names[band.zone]
        const zi = zoneIndex(data, zone)
        const c = zi !== undefined ? data.coords[zi] : undefined
        const p = c && inMap(c.lat) ? project(c.lat, c.lon) : project(0, Math.max(-178, Math.min(178, tipBand / 4)))
        const rect = wrap.current.getBoundingClientRect()
        tip = { x: rect.left + p.x, y: rect.top + p.y, zone, list: placed.filter((m) => markerOff.get(m.id) === tipBand) }
      }
    }
  }

  const clock = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }), [locale])
  const timeAt = (off: number) => clock.format(new Date(minute + off * 60_000))
  const optionId = (off: number) => `${id}-b${off}`

  return (
    <div className={cx('bz-tzmap', onChange && 'is-pickable', className)}>
      <div
        ref={wrap}
        className="bz-tzmap__map"
        role="listbox"
        tabIndex={0}
        aria-label={ariaLabel ?? t.timeZoneMap}
        aria-describedby={`${id}-keys`}
        aria-activedescendant={active !== null && bands.some((b) => b.offset === active) ? optionId(active) : undefined}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerMove}
        onPointerLeave={() => setHover(null)}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onFocus={() => active === null && setActive(startBand())}
        onBlur={() => {
          setKeyTip(false)
          setActive(null)
        }}
      >
        <canvas ref={canvas} aria-hidden />
        {bands.map((b) => {
          const list = placed.filter((m) => markerOff.get(m.id) === b.offset).map((m) => m.label)
          return (
            <div key={b.offset} id={optionId(b.offset)} className="bz-tzmap__option" role="option" aria-selected={b.offset === valueOff}>
              {[offsetLabel(b.offset), timeAt(b.offset), ...list].join(', ')}
            </div>
          )
        })}
      </div>
      <span id={`${id}-keys`} hidden>
        {t.timeZoneKeys}
      </span>
      {tip && tipBand !== null && (
        <MapTip x={tip.x} y={tip.y}>
          {renderTip ? (
            renderTip({ offsetMinutes: tipBand, label: offsetLabel(tipBand) }, tip.list, tip.zone)
          ) : (
            <>
              {tip.zone && zoneCity(tip.zone) && <b>{zoneCity(tip.zone)}</b>}
              <span>
                <em>{offsetLabel(tipBand)}</em>
                <strong>{timeAt(tipBand)}</strong>
              </span>
              {tip.list.map((m) => (
                <span key={m.id}>
                  <i className={m.tone === 'warn' ? 'is-warn' : undefined} />
                  <em>{m.label}</em>
                </span>
              ))}
            </>
          )}
        </MapTip>
      )}
    </div>
  )
}

/** Tooltip that follows the pointer, in a portal so the modal does not cut it. */
function MapTip({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  const ref = useKeepOnScreen()
  if (typeof document === 'undefined') return null
  const below = y < 110
  return createPortal(
    <div ref={ref} className={cx('bz-charttip bz-tzmap__tip', below && 'is-below')} role="status" style={{ left: x, top: below ? y + 18 : y - 12 }}>
      {children}
    </div>,
    document.body,
  )
}
