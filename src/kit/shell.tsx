import { useState, type ReactNode } from 'react'
import { MoreHorizontal, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { cx } from './components'
import { useText } from './i18n'
import type { SideGroup, SideItem } from './navigation'

/* ---------- App shell ---------- */
/**
 * Frame of an app: menu, top bar and content area.
 * `nav="top"` (default) puts the menu as buttons at the top, between the brand and the `topbar`.
 * `nav="side"` puts it in a side menu that collapses, better for an app with many screens.
 * In a narrow space both become a bar at the bottom, with the first items and a "More" button.
 * The shell takes the full height of the parent element and adapts to its width, not to the one of the window.
 */
export function AppShell<T extends string>({
  nav = 'top',
  scroll = 'inside',
  brand,
  groups,
  value,
  onChange,
  topbar,
  footer,
  defaultCollapsed = false,
  children,
}: {
  /** Where the menu goes: buttons at the top or a side menu. */
  nav?: 'top' | 'side'
  /** What scrolls: the content area, or the whole page together with the top bar. `page` is only for `nav="top"`. */
  scroll?: 'inside' | 'page'
  /** Logo and name, at the start of the top bar or of the side menu. */
  brand?: ReactNode
  /** The items of the menu. The titles show in the side menu and in "More", at the top there is only a line between the groups. */
  groups: SideGroup<T>[]
  value: T
  onChange: (id: T) => void
  /** Content of the top bar: search, notifications, avatar. */
  topbar?: ReactNode
  /** Footer of the side menu, hidden when it is collapsed. With the menu at the top it shows only in "More". */
  footer?: ReactNode
  /** Only for `nav="side"`. */
  defaultCollapsed?: boolean
  children: ReactNode
}) {
  const { t } = useText()
  const side = nav === 'side'
  const [folded, setCollapsed] = useState(defaultCollapsed)
  const collapsed = side && folded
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
    <div className={cx('bz-shell', !side && 'bz-shell--top', !side && scroll === 'page' && 'bz-shell--page', collapsed && 'is-collapsed')}>
      {side && (
        <aside className="bz-shell__side">
          {brand && <div className="bz-shell__brand">{brand}</div>}
          <nav className="bz-shell__nav" aria-label={t.menu}>
            {menu}
          </nav>
          {footer && <div className="bz-shell__foot">{footer}</div>}
        </aside>
      )}
      <div className="bz-shell__main">
        {side ? (
          <header className="bz-shell__top">
            <button type="button" className="bz-shell__toggle" aria-label={collapsed ? t.expandMenu : t.collapseMenu} aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)}>
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
            {brand && <div className="bz-shell__brand bz-shell__brand--top">{brand}</div>}
            <div className="bz-shell__topbar">{topbar}</div>
          </header>
        ) : (
          <div className="bz-shell__bar">
            <header className="bz-shell__top">
              <div className="bz-shell__brand">{brand}</div>
              <nav className="bz-tabs bz-shell__tabs" aria-label={t.menu}>
                {groups.map((g, i) => (
                  <div key={g.title ?? i} className="bz-shell__set">
                    {g.items.map((it) => item(it, 'bz-tab'))}
                  </div>
                ))}
              </nav>
              <div className="bz-shell__topbar">{topbar}</div>
            </header>
          </div>
        )}
        <main className="bz-shell__body">{children}</main>
        <div className="bz-shell__dock">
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
