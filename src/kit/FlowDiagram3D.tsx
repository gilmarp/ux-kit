import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useWidth } from './charts'
import { cx } from './components'
import type { Flow3DHandle, Flow3DPalette } from './flowDraw3d'
import type { FlowLink, FlowNode } from './flowLayout'
import { useText } from './i18n'

type Props = {
  nodes: FlowNode[]
  links: FlowLink[]
  /** Height of the drawing in px. The width is the one of the parent element. */
  height?: number
  /** With this the nodes can be clicked, with the mouse and with the keyboard. */
  onNodeClick?: (node: FlowNode) => void
  /**
   * The content of the details panel. With this, a click on a node takes the camera close to it and opens a
   * glass panel at the right with what this function returns. It closes on the X, with Esc or on a click outside.
   */
  renderDetail?: (node: FlowNode) => ReactNode
  /**
   * Width of the details panel, in px. The default is 296. It never goes over 60% of the diagram width, and
   * below 700px the panel goes to the bottom, at full width.
   */
  detailWidth?: number
  /** How much the camera looks from above, in degrees. Zero is from the front. The default is 14. */
  tilt?: number
  /** The camera slowly goes up and down, to show the depth. On by default. */
  sway?: boolean
  'aria-label'?: string
  className?: string
}

// the room around the details panel, and the smallest diagram width that keeps it at the side
const PANEL_GAP = 40
const SIDE_FROM = 700

function useStill() {
  const [still, setStill] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => setStill(media.matches)
    read()
    media.addEventListener('change', read)
    return () => media.removeEventListener('change', read)
  }, [])
  return still
}

// three does not understand var(), color-mix or transparency. Each color is painted on a 1px canvas over
// the paper color, and the result is the final color. It is read from an element inside the diagram, so a theme set
// on just a part of the page also works.
function readPalette(el: HTMLElement): Flow3DPalette {
  const probe = document.createElement('span')
  el.appendChild(probe)
  let ctx: CanvasRenderingContext2D | null = null
  try {
    ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  } catch {
    /* without canvas the color stays as it came */
  }
  const css = (name: string, fallback: string) => {
    probe.style.color = ''
    probe.style.color = `var(${name})`
    return getComputedStyle(probe).color || fallback
  }
  const paper = css('--bz-paper', '#fff')
  const solid = (name: string, fallback: string) => {
    const color = css(name, fallback)
    if (!ctx) return color
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, 1, 1)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  }
  const palette: Flow3DPalette = {
    font: getComputedStyle(el).fontFamily || 'sans-serif',
    paper: solid('--bz-paper', '#fff'),
    ink: solid('--bz-ink', '#111'),
    ink2: solid('--bz-ink-2', '#444'),
    muted: solid('--bz-muted', '#888'),
    line: solid('--bz-line', '#eee'),
    lineStrong: solid('--bz-line-strong', '#ddd'),
    primary: solid('--bz-primary-500', '#2ba695'),
    coral: solid('--bz-coral', '#ef7f68'),
    amber: solid('--bz-amber', '#f1c04f'),
    danger: solid('--bz-danger', '#b03f28'),
    warning: solid('--bz-warning', '#8a6206'),
  }
  probe.remove()
  return palette
}

const nodeText = (n: FlowNode) => [n.title, n.text, n.value, n.caption, n.badge].filter(Boolean).join(', ')

/**
 * The FlowDiagram in 3D: the same `nodes` and `links`, with raised nodes, links as pipes and the
 * camera looking from above. It opens from the front and goes down to the tilt. It frames everything by itself, with a small margin. With `renderDetail`, a click on a
 * node moves the camera closer and opens a details panel.
 * The drawing uses three.js and WebGL, and loads only when the diagram shows. Without WebGL only the list
 * of nodes and links stays, the same one that screen readers get.
 */
export function FlowDiagram3D({ nodes, links, height = 420, onNodeClick, renderDetail, detailWidth = 296, tilt = 14, sway = true, className, 'aria-label': ariaLabel }: Props) {
  const { t } = useText()
  const [ref, width] = useWidth<HTMLDivElement>()
  const stage = useRef<HTMLDivElement>(null)
  const flow = useRef<Flow3DHandle | null>(null)
  const still = useStill()
  const [ready, setReady] = useState(false)
  // changes when the theme, the mode or the font changes, so the colors are read again
  const [skin, setSkin] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const live = useRef({ nodes, onNodeClick, renderDetail })
  live.current = { nodes, onNodeClick, renderDetail }

  const pick = (id: string) => {
    const node = live.current.nodes.find((n) => n.id === id)
    if (!node) return
    // a node with no click counts as a click outside: it closes the panel
    if (node.clickable === false) return setOpen(null)
    live.current.onNodeClick?.(node)
    // a second click on the open node closes the panel
    if (live.current.renderDetail) setOpen((now) => (now === id ? null : id))
  }

  useEffect(() => {
    let alive = true
    import('./flowDraw3d')
      .then(({ createFlow3D }) => {
        if (!alive || !stage.current) return
        flow.current = createFlow3D(stage.current, { click: pick, away: () => setOpen(null) })
        setReady(true)
      })
      .catch(() => {
        /* without WebGL only the list stays */
      })
    return () => {
      alive = false
      flow.current?.destroy()
      flow.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const again = () => setSkin((n) => n + 1)
    const observer = new MutationObserver(again)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bz-theme', 'data-bz-mode'] })
    // the text is measured in the drawing, so it has to be done again when the font arrives
    document.fonts?.ready.then(again).catch(() => {})
    return () => observer.disconnect()
  }, [])

  const clickable = !!onNodeClick || !!renderDetail
  // the content of the data, so the drawing is not done again when only the array is a new one
  const signature = JSON.stringify([nodes, links])
  useEffect(() => {
    if (!ready || !flow.current || !stage.current || width <= 0) return
    flow.current.update({ nodes, links, width, height, palette: readPalette(stage.current), still, clickable, sway, tilt: (clamp(tilt, 0, 70) * Math.PI) / 180 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, signature, width, height, still, clickable, sway, tilt, skin])

  const detail = renderDetail ? nodes.find((n) => n.id === open) : undefined
  // the panel goes away with an animation, so the content of the last node stays until it ends
  const lastDetail = useRef(detail)
  if (detail) lastDetail.current = detail
  const shownDetail = detail ?? lastDetail.current

  const panelWidth = Math.round(Math.max(200, Math.min(detailWidth, width * 0.6)))

  useEffect(() => {
    // the open node left the data
    if (open && !detail) setOpen(null)
    if (ready) flow.current?.setDetail(detail ? detail.id : null, width >= SIDE_FROM ? panelWidth + PANEL_GAP : 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, open, detail?.id, width, panelWidth])

  useEffect(() => {
    if (!detail) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [detail?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const titles = new Map(nodes.map((n) => [n.id, n.title]))
  return (
    <div ref={ref} className={cx('bz-flow3d', className)} style={{ height }}>
      <div ref={stage} className="bz-flow3d__stage" aria-hidden />
      <ul className="bz-flow__list" aria-label={ariaLabel}>
        {nodes.map((n) => (
          <li key={n.id}>
            {clickable && n.clickable !== false ? (
              <button type="button" aria-expanded={renderDetail ? open === n.id : undefined} onClick={() => pick(n.id)} onFocus={() => flow.current?.setFocus(n.id)} onBlur={() => flow.current?.setFocus(null)}>
                {nodeText(n)}
              </button>
            ) : (
              nodeText(n)
            )}
          </li>
        ))}
        {links.map((l, i) => (
          <li key={`${l.from}>${l.to}>${i}`}>{[`${titles.get(l.from) ?? l.from} → ${titles.get(l.to) ?? l.to}`, l.label].filter(Boolean).join(', ')}</li>
        ))}
      </ul>
      {renderDetail && (
        <aside className={cx('bz-flow3d__panel', detail && 'is-open')} style={{ '--bz-flow3d-panel': `${panelWidth}px` } as CSSProperties} aria-hidden={!detail} aria-label={shownDetail?.title}>
          {shownDetail && (
            <>
              <button type="button" className="bz-flow3d__close" aria-label={t.close} tabIndex={detail ? 0 : -1} onClick={() => setOpen(null)}>
                <X size={16} />
              </button>
              {renderDetail(shownDetail)}
            </>
          )}
        </aside>
      )}
    </div>
  )
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
