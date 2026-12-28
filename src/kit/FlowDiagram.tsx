import { useEffect, useRef, useState } from 'react'
import { useWidth } from './charts'
import { cx } from './components'
import type { FlowHandle, FlowPalette } from './flowDraw'
import type { FlowLink, FlowNode } from './flowLayout'

export type { FlowKind, FlowLink, FlowLinkTone, FlowNode, FlowTone } from './flowLayout'

type Props = {
  nodes: FlowNode[]
  links: FlowLink[]
  /** Height of the drawing in px. The width is the one of the parent element. */
  height?: number
  /** With this the nodes can be clicked, with the mouse and with the keyboard. */
  onNodeClick?: (node: FlowNode) => void
  'aria-label'?: string
  className?: string
}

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

// Canvas does not understand var(), so each color is read, already resolved, from an element inside the diagram.
// This way a theme set on just a part of the page also works.
function readPalette(el: HTMLElement): FlowPalette {
  const probe = document.createElement('span')
  el.appendChild(probe)
  const color = (name: string, fallback: string) => {
    probe.style.color = ''
    probe.style.color = `var(${name})`
    return getComputedStyle(probe).color || fallback
  }
  const palette: FlowPalette = {
    font: getComputedStyle(el).fontFamily || 'sans-serif',
    paper: color('--bz-paper', '#fff'),
    ink: color('--bz-ink', '#111'),
    ink2: color('--bz-ink-2', '#444'),
    muted: color('--bz-muted', '#888'),
    line: color('--bz-line', '#eee'),
    lineStrong: color('--bz-line-strong', '#ddd'),
    primary: color('--bz-primary-500', '#2ba695'),
    primarySoft: color('--bz-primary-300', '#93dacb'),
    coral: color('--bz-coral', '#ef7f68'),
    amber: color('--bz-amber', '#f1c04f'),
    danger: color('--bz-danger', '#b03f28'),
    warning: color('--bz-warning', '#8a6206'),
  }
  probe.remove()
  return palette
}

const nodeText = (n: FlowNode) => [n.title, n.text, n.value, n.caption, n.badge].filter(Boolean).join(', ')

/**
 * Live flow diagram: nodes in columns, joined by lines with moving dots. More dots for
 * a higher rate. When a node comes in or goes out, the others slide to their new place.
 * The drawing is in canvas and loads only when the diagram shows. Screen readers get the list
 * of nodes and links.
 */
export function FlowDiagram({ nodes, links, height = 360, onNodeClick, className, 'aria-label': ariaLabel }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const stage = useRef<HTMLDivElement>(null)
  const flow = useRef<FlowHandle | null>(null)
  const still = useStill()
  const [ready, setReady] = useState(false)
  // changes when the theme, the mode or the font changes, so the colors are read again
  const [skin, setSkin] = useState(0)
  const live = useRef({ nodes, onNodeClick })
  live.current = { nodes, onNodeClick }

  useEffect(() => {
    let alive = true
    import('./flowDraw')
      .then(({ createFlow }) => {
        if (!alive || !stage.current) return
        flow.current = createFlow(stage.current, {
          click: (id) => {
            const node = live.current.nodes.find((n) => n.id === id)
            if (node && node.clickable !== false) live.current.onNodeClick?.(node)
          },
        })
        setReady(true)
      })
      .catch(() => {
        /* without canvas only the list stays */
      })
    return () => {
      alive = false
      flow.current?.destroy()
      flow.current = null
    }
  }, [])

  useEffect(() => {
    const again = () => setSkin((n) => n + 1)
    const observer = new MutationObserver(again)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bz-theme', 'data-bz-mode'] })
    // the text is measured in the drawing, so it has to be done again when the font arrives
    document.fonts?.ready.then(again).catch(() => {})
    return () => observer.disconnect()
  }, [])

  const clickable = !!onNodeClick
  // the content of the data, so the drawing is not done again when only the array is a new one
  const signature = JSON.stringify([nodes, links])
  useEffect(() => {
    if (!ready || !flow.current || !stage.current || width <= 0) return
    flow.current.update({ nodes, links, width, height, palette: readPalette(stage.current), still, clickable })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, signature, width, height, still, clickable, skin])

  const titles = new Map(nodes.map((n) => [n.id, n.title]))
  return (
    <div ref={ref} className={cx('bz-flow', className)} style={{ height }}>
      <div ref={stage} className="bz-flow__stage" aria-hidden />
      <ul className="bz-flow__list" aria-label={ariaLabel}>
        {nodes.map((n) => (
          <li key={n.id}>
            {onNodeClick && n.clickable !== false ? (
              <button type="button" onClick={() => onNodeClick(n)} onFocus={() => flow.current?.setFocus(n.id)} onBlur={() => flow.current?.setFocus(null)}>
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
    </div>
  )
}
