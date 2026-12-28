import { useState, type ReactNode } from 'react'
import { MoreHorizontal, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { cx } from './components'
import { useText } from './i18n'
import type { SideGroup, SideItem } from './navigation'

/* ---------- App shell ---------- */
/**
 * Frame of an app: side menu that collapses, top bar and content area.
 * In a narrow space the menu becomes a bar at the bottom, with the first items and a "More" button.
 * The shell takes the full height of the parent element and adapts to its width, not to the one of the window.
 */
export function AppShell<T extends string>({
  brand,
  groups,
  value,
  onChange,
  topbar,
  footer,
  defaultCollapsed = false,
  children,
}: {
  /** Logo and name, at the top of the menu. */
  brand?: ReactNode
  groups: SideGroup<T>[]
  value: T
  onChange: (id: T) => void
  /** Content of the top bar: search, notifications, avatar. */
  topbar?: ReactNode
  /** Footer of the side menu. Hidden when the menu is collapsed. */
  footer?: ReactNode
  defaultCollapsed?: boolean
  children: ReactNode
}) {
  const { t } = useText()
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const [sheet, setSheet] = useState(false)
  const all = groups.flatMap((g) => g.items)
  const quick = all.slice(0, 4)

  const item = (it: SideItem<T>, cls: string) => (
    <button
      key={it.id}
      type="button"
      className={cls}
      aria-current={it.id === value ? 'page' : undefined}
      title={collapsed ? it.label : undefined}
      onClick={() => {
        onChange(it.id)
        setSheet(false)
      }}
    >
      {it.icon}
      <span>{it.label}</span>
      {it.badge != null && <i className="bz-side__badge">{it.badge}</i>}
    </button>
  )
  const menu = groups.map((g, i) => (
    <div key={g.title ?? i} className="bz-shell__group">
      {g.title && <p className="bz-side__title">{g.title}</p>}
      {g.items.map((it) => item(it, 'bz-side__item'))}
    </div>
  ))

  return (
    <div className={cx('bz-shell', collapsed && 'is-collapsed')}>
      <aside className="bz-shell__side">
        {brand && <div className="bz-shell__brand">{brand}</div>}
        <nav className="bz-shell__nav" aria-label={t.menu}>
          {menu}
        </nav>
        {footer && <div className="bz-shell__foot">{footer}</div>}
      </aside>
      <div className="bz-shell__main">
        <header className="bz-shell__top">
          <button type="button" className="bz-shell__toggle" aria-label={collapsed ? t.expandMenu : t.collapseMenu} aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)}>
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          {brand && <div className="bz-shell__brand bz-shell__brand--top">{brand}</div>}
          <div className="bz-shell__topbar">{topbar}</div>
        </header>
        <main className="bz-shell__body">{children}</main>
        <nav className="bz-shell__bottom" aria-label={t.menu}>
          {quick.map((it) => item(it, 'bz-shell__tab'))}
          {all.length > quick.length && (
            <button type="button" className="bz-shell__tab" aria-expanded={sheet} onClick={() => setSheet(true)}>
              <MoreHorizontal size={18} />
              <span>{t.more}</span>
            </button>
          )}
        </nav>
      </div>
      {sheet && (
        <div className="bz-shell__sheet" onMouseDown={(e) => e.target === e.currentTarget && setSheet(false)}>
          <div role="dialog" aria-label={t.menu}>
            <button type="button" className="bz-win__x" aria-label={t.close} onClick={() => setSheet(false)}>
              <X size={17} />
            </button>
            {menu}
            {footer && <div className="bz-shell__foot">{footer}</div>}
          </div>
        </div>
      )}
    </div>
  )
}
