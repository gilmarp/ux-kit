import { useEffect, useRef, useState } from 'react'
import { useWidth } from './charts'
import { cx } from './components'
import type { FlowHandle, FlowPalette } from './flowDraw'
import type { FlowLink, FlowNode } from './flowLayout'

export type { FlowKind, FlowLink, FlowLinkTone, FlowNode, FlowTone } from './flowLayout'

type Props = {
  nodes: FlowNode[]
  links: FlowLink[]
  /** Altura do desenho em px. A largura é a do elemento pai. */
  height?: number
  /** Com isto os nós viram clicáveis, com o mouse e com o teclado. */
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

// Canvas não entende var(), então cada cor é lida já resolvida de um elemento de dentro do diagrama.
// Assim um tema posto só num trecho da página também vale.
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
 * Diagrama de fluxo ao vivo: nós em colunas, ligados por linhas com pontos que andam. Mais pontos para
 * uma taxa maior. Quando um nó entra ou sai, os outros deslizam até o lugar novo.
 * O desenho é em canvas e só carrega quando o diagrama aparece. Quem usa leitor de tela recebe a lista
 * dos nós e das ligações.
 */
export function FlowDiagram({ nodes, links, height = 360, onNodeClick, className, 'aria-label': ariaLabel }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const stage = useRef<HTMLDivElement>(null)
  const flow = useRef<FlowHandle | null>(null)
  const still = useStill()
  const [ready, setReady] = useState(false)
  // muda quando o tema, o modo ou a fonte mudam, para as cores serem lidas de novo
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
        /* sem canvas fica só a lista */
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
    // o texto é medido no desenho, então precisa ser refeito quando a fonte chega
    document.fonts?.ready.then(again).catch(() => {})
    return () => observer.disconnect()
  }, [])

  const clickable = !!onNodeClick
  // o conteúdo dos dados, para não refazer o desenho quando só a lista é outra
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
