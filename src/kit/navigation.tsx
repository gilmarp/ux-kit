import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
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
