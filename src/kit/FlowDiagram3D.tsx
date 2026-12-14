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
  /** Altura do desenho em px. A largura é a do elemento pai. */
  height?: number
  /** Com isto os nós viram clicáveis, com o mouse e com o teclado. */
  onNodeClick?: (node: FlowNode) => void
  /**
   * O conteúdo do painel de detalhes. Com isto, clicar num nó leva a câmera para perto dele e abre um
   * painel de vidro à direita com o que esta função devolver. Fecha no X, com Esc ou clicando fora.
   */
  renderDetail?: (node: FlowNode) => ReactNode
  /**
   * Largura do painel de detalhes, em px. O padrão é 296. Não passa de 60% da largura do diagrama, e
   * abaixo de 700px o painel fica embaixo, na largura toda.
   */
  detailWidth?: number
  /** Quanto a câmera olha de cima, em graus. Zero é de frente. O padrão é 14. */
  tilt?: number
  /** A câmera sobe e desce devagar, para o relevo aparecer. Ligado por padrão. */
  sway?: boolean
  'aria-label'?: string
  className?: string
}

// a folga em volta do painel de detalhes, e a largura mínima do diagrama para ele ficar ao lado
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

// O three não entende var(), color-mix nem transparência. Cada cor é pintada num canvas de 1px por cima
// do papel, e o que sai é a cor final. É lida de um elemento de dentro do diagrama, então um tema posto
// só num trecho da página também vale.
function readPalette(el: HTMLElement): Flow3DPalette {
  const probe = document.createElement('span')
  el.appendChild(probe)
  let ctx: CanvasRenderingContext2D | null = null
  try {
    ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  } catch {
    /* sem canvas fica a cor como veio */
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
 * O FlowDiagram em 3D: os mesmos `nodes` e `links`, com os nós em relevo, as ligações como canos e a
 * câmera vista de cima. Abre de frente e desce até a inclinação. Enquadra tudo sozinho, com uma margem pequena. Com `renderDetail`, o clique num
 * nó aproxima a câmera e abre um painel de detalhes.
 * O desenho usa three.js e WebGL, e só carrega quando o diagrama aparece. Sem WebGL fica só a lista
 * dos nós e das ligações, que é a mesma que o leitor de tela recebe.
 */
export function FlowDiagram3D({ nodes, links, height = 420, onNodeClick, renderDetail, detailWidth = 296, tilt = 14, sway = true, className, 'aria-label': ariaLabel }: Props) {
  const { t } = useText()
  const [ref, width] = useWidth<HTMLDivElement>()
  const stage = useRef<HTMLDivElement>(null)
  const flow = useRef<Flow3DHandle | null>(null)
  const still = useStill()
  const [ready, setReady] = useState(false)
  // muda quando o tema, o modo ou a fonte mudam, para as cores serem lidas de novo
  const [skin, setSkin] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const live = useRef({ nodes, onNodeClick, renderDetail })
  live.current = { nodes, onNodeClick, renderDetail }

  const pick = (id: string) => {
    const node = live.current.nodes.find((n) => n.id === id)
    if (!node) return
    // um nó sem clique vale como clicar fora: fecha o painel
    if (node.clickable === false) return setOpen(null)
    live.current.onNodeClick?.(node)
    // clicar de novo no nó aberto fecha o painel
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
        /* sem WebGL fica só a lista */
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
    // o texto é medido no desenho, então precisa ser refeito quando a fonte chega
    document.fonts?.ready.then(again).catch(() => {})
    return () => observer.disconnect()
  }, [])

  const clickable = !!onNodeClick || !!renderDetail
  // o conteúdo dos dados, para não refazer o desenho quando só a lista é outra
  const signature = JSON.stringify([nodes, links])
  useEffect(() => {
    if (!ready || !flow.current || !stage.current || width <= 0) return
    flow.current.update({ nodes, links, width, height, palette: readPalette(stage.current), still, clickable, sway, tilt: (clamp(tilt, 0, 70) * Math.PI) / 180 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, signature, width, height, still, clickable, sway, tilt, skin])

  const detail = renderDetail ? nodes.find((n) => n.id === open) : undefined
  // o painel some com animação, então o conteúdo do último nó fica até ela acabar
  const lastDetail = useRef(detail)
  if (detail) lastDetail.current = detail
  const shownDetail = detail ?? lastDetail.current

  const panelWidth = Math.round(Math.max(200, Math.min(detailWidth, width * 0.6)))

  useEffect(() => {
    // o nó aberto saiu dos dados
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
