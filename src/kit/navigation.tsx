import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { cx } from './components'
import { useText } from './i18n'

/* ---------- Side menu ---------- */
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

/* ---------- Breadcrumbs ---------- */
export function Breadcrumbs({
  items,
  onNavigate,
}: {
  items: { label: string; href?: string }[]
  /** Gets the href on click, so the app router changes the page without a reload. */
  onNavigate?: (href: string) => void
}) {
  const { t } = useText()
  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    // a click with Ctrl, Cmd or the middle button still opens in another tab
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

/* ---------- Page header ---------- */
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
  /** Goes to Breadcrumbs, see it there. */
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

/* ---------- Line tabs ---------- */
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

/* ---------- Pagination ---------- */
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

/* ---------- Accordion ---------- */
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

/* ---------- Steps ---------- */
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

/* ---------- Bar fixed at the top ---------- */
/**
 * Put the `ref` on an empty element (the mark), right after the page header.
 * `past` becomes true when the mark leaves the window at the top.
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
 * Short version of the page header. It stays at the top of the window and slides in
 * when `show` is true, so the main part of the page does not go away on scroll.
 * Use it with `useScrolledPast` and a mark: `<div ref={ref} className="bz-sticky__mark" />`.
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
  /** Link to the home page, with the app logo. */
  home?: ReactNode
  /** Left: where I am and the state. Details in `.bz-sticky__facts` are hidden on a narrow screen. */
  lead: ReactNode
  /** Middle: tabs or filters. */
  children?: ReactNode
  /** Right: the main buttons. */
  actions?: ReactNode
  label?: string
}) {
  const { t } = useText()
  // Pages come in with a transform animation, and that breaks position fixed inside them.
  // That is why the bar is drawn in the body, after the first render in the browser.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  // Tells the page how much space the bar takes, so the fixed header of the Table stays under it.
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
        {/* a part of the page can put its own piece here, see StickyBarExtra */}
        <div className="bz-sticky__extra" id={EXTRA_ID} />
        {children && <div className="bz-sticky__mid">{children}</div>}
        {actions && <div className="bz-sticky__actions">{actions}</div>}
      </div>
    </div>,
    document.body,
  )
}

/**
 * Lets a part of the page put something in the StickyBar of that page, right after `lead`.
 * For example the item that is open inside a tab. It works for one StickyBar per page.
 */
export function StickyBarExtra({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null)

  useEffect(() => {
    // The bar is drawn only after the first render, so the place may not exist yet.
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

/* ---------- "There is more below" balloon ---------- */
/**
 * Round balloon with an icon, at the bottom corner of the window, that says there is more content below the fold.
 * It shows only if the `target` is out of the window, below it, and the page is at the top. It waits `delay` and then
 * waits for the page to stop its animations. While the page loads (a `Skeleton` of the kit or an element with
 * `aria-busy="true"` in the document, or `ready` false) it does not come, and the `delay` counts again when the loading ends. On scroll, it goes up with the page and fades. It shows once each time the page opens,
 * and if the person scrolls before that, it does not show. A click scrolls to the `target`.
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
  /** The part of the page that is below the fold. */
  target: RefObject<HTMLElement | null>
  /** It is not shown on the screen, it is the text of the tooltip and of the screen reader. */
  label: string
  icon: ReactNode
  /** How long to wait after the page opens, in ms. */
  delay?: number
  /** How many px the page scrolls until the balloon is gone. */
  fadeDistance?: number
  side?: 'right' | 'left'
  /** The element that scrolls, when it is not the window. */
  container?: RefObject<HTMLElement | null>
  /** Pass false while the page data has not arrived, so the balloon waits. */
  ready?: boolean
}) {
  const [on, setOn] = useState(false)
  const box = useRef<HTMLButtonElement>(null)
  const isReady = useRef(ready)
  isReady.current = ready

  useEffect(() => {
    const scroller: HTMLElement | Window = container?.current ?? window
    const scrolled = () => container?.current?.scrollTop ?? window.scrollY
    // where the visible part ends: the end of the window or the end of the element that scrolls, what comes first
    const fold = () => Math.min(window.innerHeight, container?.current?.getBoundingClientRect().bottom ?? Infinity) - 24
    const below = () => {
      const el = target.current
      return !!el && el.getBoundingClientRect().top > fold()
    }
    // nothing on the page is animating: no animation or transition with an end is still running
    const still = () => (document.getAnimations?.() ?? []).every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity)

    // the page is still loading: the app said so with `ready`, or there is a kit Skeleton or an aria-busy in the document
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
        // scrolled before the balloon came: the person found the way, it does not come anymore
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
        // checks again while it loads, and gives up if the page never gets ready
        wasLoading = true
        if (loadingTries++ < 60) timer = window.setTimeout(look, 500)
        return
      }
      if (wasLoading) {
        // just finished loading: the wait time counts again from here
        wasLoading = false
        timer = window.setTimeout(look, delay)
        return
      }
      const ready = scrolled() < 8 && below()
      // the part may not be on the page yet (it is loading), and the page may still be moving: check again for some seconds
      if ((!ready || !still()) && tries++ < 24) {
        timer = window.setTimeout(look, 500)
        return
      }
      if (ready) {
        shown = true
        setOn(true)
      }
    }
    // the window got bigger and the part is already in view: the balloon has nothing more to say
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
  // in the body: a parent with transform holds position fixed inside it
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
