import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { cx } from './components'
import { useText } from './i18n'

/* ---------- Menu lateral ---------- */
export type SideItem<T extends string> = { id: T; label: string; icon?: ReactNode; badge?: ReactNode }
export type SideGroup<T extends string> = { title?: string; items: SideItem<T>[] }

export function Sidebar<T extends string>({
  groups,
  value,
  onChange,
  header,
  footer,
}: {
  groups: SideGroup<T>[]
  value: T
  onChange: (id: T) => void
  header?: ReactNode
  footer?: ReactNode
}) {
  return (
    <nav className="bz-side">
      {header && <div className="bz-side__head">{header}</div>}
      {groups.map((g, i) => (
        <div key={g.title ?? i} className="bz-side__group">
          {g.title && <p className="bz-side__title">{g.title}</p>}
          {g.items.map((it) => (
            <button
              key={it.id}
              type="button"
              className="bz-side__item"
              aria-current={it.id === value ? 'page' : undefined}
              onClick={() => onChange(it.id)}
            >
              {it.icon}
              <span>{it.label}</span>
              {it.badge != null && <span className="bz-side__badge">{it.badge}</span>}
            </button>
          ))}
        </div>
      ))}
      {footer && <div className="bz-side__foot">{footer}</div>}
    </nav>
  )
}

/* ---------- Caminho de páginas ---------- */
export function Breadcrumbs({
  items,
  onNavigate,
}: {
  items: { label: string; href?: string }[]
  /** Recebe o href no clique, para o roteador do app trocar de página sem recarregar. */
  onNavigate?: (href: string) => void
}) {
  const { t } = useText()
  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    // clique com Ctrl, Cmd ou botão do meio continua abrindo em outra aba
    if (!onNavigate || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onNavigate(href)
  }
  return (
    <nav className="bz-crumbs" aria-label={t.path}>
      {items.map((it, i) => (
        <span key={it.label}>
          {i > 0 && <ChevronRight size={13} />}
          {it.href ? (
            <a href={it.href} onClick={(e) => go(e, it.href!)}>
              {it.label}
            </a>
          ) : (
            <b aria-current="page">{it.label}</b>
          )}
        </span>
      ))}
    </nav>
  )
}

/* ---------- Cabeçalho de página ---------- */
export function PageHeader({
  title,
  subtitle,
  crumbs,
  onNavigate,
  actions,
}: {
  title: ReactNode
  subtitle?: ReactNode
  crumbs?: { label: string; href?: string }[]
  /** Vai para o Breadcrumbs, veja lá. */
  onNavigate?: (href: string) => void
  actions?: ReactNode
}) {
  return (
    <header className="bz-pagehead">
      <div>
        {crumbs && <Breadcrumbs items={crumbs} onNavigate={onNavigate} />}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="bz-pagehead__actions">{actions}</div>}
    </header>
  )
}

/* ---------- Abas com linha ---------- */
export function LineTabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { id: T; label: string; count?: number }[]
  value: T
  onChange: (id: T) => void
}) {
  return (
    <div className="bz-ltabs" role="tablist">
      {items.map((it) => (
        <button key={it.id} type="button" role="tab" aria-selected={it.id === value} className="bz-ltab" onClick={() => onChange(it.id)}>
          {it.label}
          {it.count != null && <span>{it.count}</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------- Paginação ---------- */
function pageList(page: number, pages: number): (number | '…')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const out: (number | '…')[] = [1]
  const from = Math.max(2, Math.min(page - 1, pages - 4))
  const to = Math.min(pages - 1, Math.max(page + 1, 5))
  if (from > 2) out.push('…')
  for (let i = from; i <= to; i++) out.push(i)
  if (to < pages - 1) out.push('…')
  out.push(pages)
  return out
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  const { t } = useText()
  return (
    <nav className="bz-pages" aria-label={t.pages}>
      <button type="button" aria-label={t.prevPage} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={16} />
      </button>
      {pageList(page, pages).map((p, i) =>
        p === '…' ? (
          <span key={`g${i}`}>…</span>
        ) : (
          <button key={p} type="button" aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)}>
            {p}
          </button>
        ),
      )}
      <button type="button" aria-label={t.nextPage} disabled={page >= pages} onClick={() => onChange(page + 1)}>
        <ChevronRight size={16} />
      </button>
    </nav>
  )
}

/* ---------- Sanfona ---------- */
export function Accordion({
  items,
  multiple,
  defaultOpen = [],
}: {
  items: { id: string; title: ReactNode; content: ReactNode }[]
  multiple?: boolean
  defaultOpen?: string[]
}) {
  const [open, setOpen] = useState<string[]>(defaultOpen)
  const toggle = (id: string) =>
    setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : multiple ? [...o, id] : [id]))
  return (
    <div className="bz-acc">
      {items.map((it) => {
        const on = open.includes(it.id)
        return (
          <div key={it.id} className={cx('bz-acc__item', on && 'is-open')}>
            <button type="button" className="bz-acc__head" aria-expanded={on} onClick={() => toggle(it.id)}>
              {it.title}
              <ChevronDown size={17} />
            </button>
            <div className="bz-acc__panel" hidden={!on}>
              {it.content}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Passos ---------- */
export function Steps({ items, current }: { items: { label: string; hint?: string }[]; current: number }) {
  return (
    <ol className="bz-steps">
      {items.map((it, i) => (
        <li key={it.label} className={cx('bz-step', i < current && 'is-done', i === current && 'is-current')} aria-current={i === current ? 'step' : undefined}>
          <span className="bz-step__num">{i < current ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
          <span className="bz-step__text">
            <b>{it.label}</b>
            {it.hint && <small>{it.hint}</small>}
          </span>
        </li>
      ))}
    </ol>
  )
}

/* ---------- Barra presa no topo ---------- */
/**
 * Coloque o `ref` em um elemento vazio (o marco), logo depois do cabeçalho da página.
 * `past` vira true quando o marco sai da janela por cima.
 */
export function useScrolledPast<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null)
  const [past, setPast] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return { ref, past }
}

const EXTRA_ID = 'bz-sticky-extra'

/**
 * Versão curta do cabeçalho da página. Fica presa no topo da janela e desliza para dentro
 * quando `show` é true, para o principal da página não sumir ao rolar.
 * Use junto com `useScrolledPast` e um marco: `<div ref={ref} className="bz-sticky__mark" />`.
 */
export function StickyBar({
  show,
  home,
  lead,
  children,
  actions,
  label,
}: {
  show: boolean
  /** Link para a página inicial, com o logo do app. */
  home?: ReactNode
  /** Esquerda: onde estou e o estado. Detalhes em `.bz-sticky__facts` somem em tela estreita. */
  lead: ReactNode
  /** Meio: abas ou filtros. */
  children?: ReactNode
  /** Direita: os botões principais. */
  actions?: ReactNode
  label?: string
}) {
  const { t } = useText()
  // As páginas entram com animação de transform, e isso quebra o position fixed dentro delas.
  // Por isso a barra é desenhada no body, depois da primeira renderização no navegador.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  // Avisa a página de quanto espaço a barra ocupa, para o cabeçalho preso da Table ficar embaixo dela.
  useEffect(() => {
    if (!show) return
    const root = document.documentElement
    root.style.setProperty('--bz-sticky-offset', '66px')
    return () => {
      root.style.removeProperty('--bz-sticky-offset')
    }
  }, [show])
  if (!mounted) return null

  return createPortal(
    <div className={cx('bz-sticky', show && 'is-on')} role="region" aria-label={label ?? t.pageSummary} aria-hidden={!show}>
      <div className="bz-sticky__in">
        {home && <div className="bz-sticky__home">{home}</div>}
        <div className="bz-sticky__lead">{lead}</div>
        {/* uma parte da página pode pôr o seu pedaço aqui, veja StickyBarExtra */}
        <div className="bz-sticky__extra" id={EXTRA_ID} />
        {children && <div className="bz-sticky__mid">{children}</div>}
        {actions && <div className="bz-sticky__actions">{actions}</div>}
      </div>
    </div>,
    document.body,
  )
}

/**
 * Deixa uma parte da página pôr algo na StickyBar dessa página, logo depois do `lead`.
 * Por exemplo o item que está aberto dentro de uma aba. Vale para uma StickyBar por página.
 */
export function StickyBarExtra({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null)

  useEffect(() => {
    // A barra só é desenhada depois da primeira renderização, então o lugar pode ainda não existir.
    let frame = 0
    const find = () => {
      const el = document.getElementById(EXTRA_ID)
      if (el) setTarget(el)
      else frame = requestAnimationFrame(find)
    }
    find()
    return () => cancelAnimationFrame(frame)
  }, [])

  return target ? createPortal(children, target) : null
}

/* ---------- Balão de "tem mais embaixo" ---------- */
/**
 * Balão redondo com um ícone, preso no canto de baixo da janela, que avisa que tem mais conteúdo abaixo da dobra.
 * Só aparece se o `target` estiver fora da janela, por baixo, e a página estiver no topo. Espera `delay` e depois
 * espera a página parar de animar. Enquanto a página carrega (um `Skeleton` do kit ou um elemento com
 * `aria-busy="true"` no documento, ou `ready` false) ele não vem, e o `delay` conta de novo quando ela termina. Ao rolar, sobe junto com a página e some. Aparece uma vez por abertura da página,
 * e se a pessoa rolar antes, não aparece. O clique rola até o `target`.
 */
export function ScrollHint({
  target,
  label,
  icon,
  delay = 3500,
  fadeDistance = 180,
  side = 'right',
  container,
  ready = true,
}: {
  /** A parte da página que está abaixo da dobra. */
  target: RefObject<HTMLElement | null>
  /** Não aparece escrito, é o texto da dica e do leitor de tela. */
  label: string
  icon: ReactNode
  /** Quanto esperar depois de a página abrir, em ms. */
  delay?: number
  /** Quantos px a página rola até o balão sumir. */
  fadeDistance?: number
  side?: 'right' | 'left'
  /** O elemento que rola, quando não é a janela. */
  container?: RefObject<HTMLElement | null>
  /** Passe false enquanto os dados da página não chegaram, para o balão esperar. */
  ready?: boolean
}) {
  const [on, setOn] = useState(false)
  const box = useRef<HTMLButtonElement>(null)
  const isReady = useRef(ready)
  isReady.current = ready

  useEffect(() => {
    const scroller: HTMLElement | Window = container?.current ?? window
    const scrolled = () => container?.current?.scrollTop ?? window.scrollY
    // onde a parte visível termina: o fim da janela ou o fim do elemento que rola, o que vier antes
    const fold = () => Math.min(window.innerHeight, container?.current?.getBoundingClientRect().bottom ?? Infinity) - 24
    const below = () => {
      const el = target.current
      return !!el && el.getBoundingClientRect().top > fold()
    }
    // nada na página anima: nenhuma animação ou transição com fim ainda está rodando
    const still = () => (document.getAnimations?.() ?? []).every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity)

    // a página ainda carrega: o app avisou com `ready`, ou tem um Skeleton do kit ou um aria-busy no documento
    const loading = () => !isReady.current || !!document.querySelector('.bz-skel, [aria-busy="true"]')

    let done = false
    let shown = false
    let timer = 0
    let tries = 0
    let loadingTries = 0
    let wasLoading = false
    const move = () => {
      const y = scrolled()
      if (!shown) {
        // rolou antes de o balão vir: a pessoa achou o caminho, ele não vem mais
        if (y >= 8) {
          done = true
          window.clearTimeout(timer)
        }
        return
      }
      const el = box.current
      if (!el) return
      const left = Math.max(0, 1 - y / fadeDistance)
      el.style.setProperty('--bz-scrollhint-rise', `${-y}px`)
      el.style.setProperty('--bz-scrollhint-fade', String(left))
      if (left === 0) hide()
    }
    const hide = () => {
      done = true
      shown = false
      setOn(false)
    }
    const look = () => {
      if (done) return
      if (loading()) {
        // olha de novo enquanto carrega, e desiste se a página nunca ficar pronta
        wasLoading = true
        if (loadingTries++ < 60) timer = window.setTimeout(look, 500)
        return
      }
      if (wasLoading) {
        // acabou de carregar: o tempo de espera conta de novo a partir daqui
        wasLoading = false
        timer = window.setTimeout(look, delay)
        return
      }
      const ready = scrolled() < 8 && below()
      // a parte pode não estar na página ainda (ela carrega), e a página pode ainda estar se mexendo: olha de novo por uns segundos
      if ((!ready || !still()) && tries++ < 24) {
        timer = window.setTimeout(look, 500)
        return
      }
      if (ready) {
        shown = true
        setOn(true)
      }
    }
    // a janela cresceu e a parte já aparece: o balão não tem mais o que avisar
    const resize = () => {
      if (shown && !below()) hide()
    }
    timer = window.setTimeout(look, delay)
    scroller.addEventListener('scroll', move, { passive: true })
    window.addEventListener('resize', resize)
    return () => {
      done = true
      window.clearTimeout(timer)
      scroller.removeEventListener('scroll', move)
      window.removeEventListener('resize', resize)
    }
  }, [target, container, delay, fadeDistance])

  if (!on) return null
  // no body: um pai com transform prende o position fixed dentro dele
  return createPortal(
    <button
      ref={box}
      type="button"
      className={cx('bz-scrollhint', side === 'left' && 'bz-scrollhint--left')}
      aria-label={label}
      title={label}
      onClick={() => target.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
    >
      <span className="bz-scrollhint__body">{icon}</span>
    </button>,
    document.body,
  )
}
