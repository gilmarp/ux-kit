import { useEffect, useRef, useState, type ReactNode } from 'react'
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
 * `notch` changes the look of the menu at the top and of the bar at the bottom: the current screen is a button
 * that sits in a notch of the bar, and it hops to the screen that was picked.
 * The shell takes the full height of the parent element and adapts to its width, not to the one of the window.
 */
export function AppShell<T extends string>({
  nav = 'top',
  scroll = 'inside',
  notch = false,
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
  /** The current screen as a button in a notch of the bar, that hops when the screen changes. For the menu at the top and for the bar at the bottom, not for the side menu. */
  notch?: boolean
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
  const more = all.length > quick.length
  // where the button of the notch is, -1 when the current screen is not in the menu
  const topSpot = all.findIndex((it) => it.id === value)
  // at the bottom it goes to "More" when the screen is inside it
  const at = quick.findIndex((it) => it.id === value)
  const spot = at >= 0 ? at : more && topSpot >= 0 ? quick.length : -1
  const hop = useNotch<HTMLElement>(notch, spot, NOTCH_BOTTOM)
  const topHop = useNotch<HTMLDivElement>(notch && !side, topSpot, NOTCH_TOP)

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
  const sets = groups.map((g, i) => (
    <div key={g.title ?? i} className="bz-shell__set">
      {g.items.map((it) => item(it, 'bz-tab'))}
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
              <nav className={cx('bz-tabs bz-shell__tabs', notch && 'bz-shell__tabs--notch')} aria-label={t.menu}>
                {notch ? (
                  <div ref={topHop.ref} className="bz-shell__rail">
                    <NotchShape />
                    {sets}
                    <div className="bz-notch__fab" aria-hidden="true">
                      {all.map((it, i) => (
                        <span key={it.id} className={cx(i === topHop.icon && 'is-on')}>
                          {it.icon}
                          <span>{it.label}</span>
                          {it.badge != null && <i className="bz-side__badge">{it.badge}</i>}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  sets
                )}
              </nav>
              <div className="bz-shell__topbar">{topbar}</div>
            </header>
          </div>
        )}
        <main className="bz-shell__body">{children}</main>
        <div className="bz-shell__dock">
          <nav ref={hop.ref} className={cx('bz-shell__bottom', notch && 'bz-shell__bottom--notch')} aria-label={t.menu}>
            {notch && <NotchShape />}
            {quick.map((it, i) => item(it, cx('bz-shell__tab', notch && i === spot && 'is-on')))}
            {more && (
              <button type="button" className={cx('bz-shell__tab', notch && spot === quick.length && 'is-on')} aria-expanded={sheet} onClick={() => setSheet(true)}>
                <MoreHorizontal size={18} />
                <span>{t.more}</span>
              </button>
            )}
            {notch && (
              <div className="bz-notch__fab" aria-hidden="true">
                {quick.map((it, i) => (
                  <span key={it.id} className={cx(i === hop.icon && 'is-on')}>
                    {it.icon}
                  </span>
                ))}
                {more && (
                  <span className={cx(quick.length === hop.icon && 'is-on')}>
                    <MoreHorizontal size={18} />
                  </span>
                )}
              </div>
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

/* ---------- Bar with the notch ---------- */
type Spring = [stiffness: number, damping: number]
type NotchKind = {
  /** The buttons of the bar, the notch goes to the middle of one of them. */
  tabs: string
  /** The notch is in the bottom edge of the bar and the button hangs under it. */
  flip: boolean
  /** The button has the width of the tab, with the icon and the name. If not, it is a circle. */
  pill: boolean
  // sizes, in px
  /** Corner of the bar. */
  r: number
  /** Half of the height of the button. */
  btn: number
  /** Space between the button and the notch. */
  gap: number
  /** How far each end of the notch goes from the center of the round end of the button. */
  half: number
  /** How far out of the bar the center of the button is at rest. Negative puts it inside the bar. */
  rest: number
  /** The same at the farthest point of the hop. */
  peak: number
  /** Depth of the notch while the button is in the air. */
  deep: number
}
const NOTCH_BOTTOM: NotchKind = { tabs: '.bz-shell__tab', flip: false, pill: false, r: 22, btn: 22, gap: 4, half: 38, rest: 1, peak: 30, deep: 35 }
const NOTCH_TOP: NotchKind = { tabs: '.bz-tab', flip: true, pill: true, r: 24, btn: 19, gap: 6, half: 40, rest: -12, peak: 27, deep: 40 }
// timing, in seconds
const NOTCH_SWAP = 0.12 // when what is inside the button changes
const NOTCH_BACK = 0.26 // when the button starts to come back to the bar
const NOTCH_SLIDE: Spring = [300, 28] // to the side, with a very small overshoot
const NOTCH_OUT: Spring = [500, 40] // away from the bar, fast
const NOTCH_IN: Spring = [300, 18] // back to the bar, it goes a bit too deep and comes back
const NOTCH_OPEN: Spring = [400, 40] // the notch shows and hides

function spring(pos: number, vel: number, to: number, [k, damp]: Spring, dt: number): [number, number] {
  const v = vel + (-k * (pos - to) - damp * vel) * dt
  return [pos + v * dt, v]
}

/**
 * The bar as one SVG path, so the notch can move and change its depth.
 * The first seven paths are the shadow: the same shape, each one wider and almost transparent, so the shadow follows the notch.
 * A drop-shadow filter is not used because it left pieces of the shadow on the screen in Safari.
 */
function NotchShape() {
  return (
    <svg className="bz-notch" aria-hidden="true">
      {[28, 24, 20, 16, 12, 8, 4].map((w) => (
        <path key={w} className="bz-notch__sh" strokeWidth={w} />
      ))}
      <path />
    </svg>
  )
}

/**
 * Moves the notch and its button to the tab `spot`. -1 hides both.
 * The shape is drawn on each frame straight in the DOM, React only changes what shows inside the button.
 */
function useNotch<E extends HTMLElement>(on: boolean, spot: number, kind: NotchKind) {
  const ref = useRef<E>(null)
  const [icon, setIcon] = useState(spot)
  const go = useRef<(spot: number) => void>()

  useEffect(() => {
    const el = ref.current
    const fab = el?.querySelector<HTMLElement>('.bz-notch__fab')
    if (!on || !el || !fab) return
    const paths = [...el.querySelectorAll<SVGPathElement>('.bz-notch path')]
    const { r, btn, gap, half } = kind
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let w = 0
    let h = 0
    let centers: number[] = []
    let widths: number[] = []
    let target = -1
    let first = true
    let frame = 0
    let last = 0
    // x is the center of the notch and wide the width of the button.
    // lift goes from 0 (at rest) to 1 (farthest from the bar), open from 0 (no notch) to 1.
    const s = { x: 0, vx: 0, wide: btn * 2, vw: 0, lift: 0, vl: 0, open: 0, vo: 0, toX: 0, toWide: btn * 2, toLift: 0, toOpen: 0, since: 0, swapped: true }

    const draw = () => {
      if (!w) return
      const c = s.x
      const open = Math.max(0, s.open)
      // how far out of the bar the center of the button is
      const out = kind.rest + (kind.peak - kind.rest) * s.lift
      // the notch is never less deep than the button needs
      const d = open * Math.max(btn + gap - out, btn + gap - kind.rest + (kind.deep - btn - gap + kind.rest) * Math.max(0, s.lift))
      // the flat part of the notch, between the two round ends of the button
      const flat = Math.max(0, s.wide / 2 - btn)
      const xs = c - flat - half
      const xe = c + flat + half
      // near the end of the bar the notch eats the corner
      const rl = r + (Math.min(r, Math.max(0, xs)) - r) * Math.min(1, open)
      const rr = r + (Math.min(r, Math.max(0, w - xe)) - r) * Math.min(1, open)
      const n = (v: number) => v.toFixed(2)
      // written with the notch in the top edge, y turns it upside down for the other one
      const y = (v: number) => n(kind.flip ? h - v : v)
      // With no notch the edge is a straight line. The notch may be at a place outside of the bar,
      // when no screen was picked yet, and its ends would draw a line out of the bar.
      const cut =
        open < 0.001
          ? ''
          : `L${n(xs)} ${y(0)}` +
            `C${n(xs + half * 0.42)} ${y(0)} ${n(c - flat - half * 0.66)} ${y(d)} ${n(c - flat)} ${y(d)}L${n(c + flat)} ${y(d)}` +
            `C${n(c + flat + half * 0.66)} ${y(d)} ${n(xe - half * 0.42)} ${y(0)} ${n(xe)} ${y(0)}`
      const shape =
        `M0 ${y(rl)}Q0 ${y(0)} ${n(rl)} ${y(0)}${cut}` +
        `L${n(w - rr)} ${y(0)}Q${w} ${y(0)} ${w} ${y(rr)}L${w} ${y(h - r)}Q${w} ${y(h)} ${w - r} ${y(h)}L${r} ${y(h)}Q0 ${y(h)} 0 ${y(h - r)}Z`
      for (const path of paths) path.setAttribute('d', shape)
      if (kind.pill) fab.style.width = `${n(s.wide)}px`
      fab.style.transform = `translate(${n(c - s.wide / 2)}px, ${n((kind.flip ? h + out : -out) - btn)}px) scale(${n(open)})`
    }

    const rest = () => {
      cancelAnimationFrame(frame)
      frame = 0
      Object.assign(s, { x: s.toX, vx: 0, wide: s.toWide, vw: 0, lift: 0, vl: 0, open: s.toOpen, vo: 0, toLift: 0, swapped: true })
      draw()
    }

    const tick = (now: number) => {
      let dt = Math.min(0.034, (now - last) / 1000)
      last = now
      while (dt > 0) {
        const step = Math.min(dt, 1 / 240)
        dt -= step
        s.since += step
        if (!s.swapped && s.since >= NOTCH_SWAP) {
          s.swapped = true
          setIcon(target)
        }
        if (s.since >= NOTCH_BACK) s.toLift = 0
        ;[s.x, s.vx] = spring(s.x, s.vx, s.toX, NOTCH_SLIDE, step)
        ;[s.wide, s.vw] = spring(s.wide, s.vw, s.toWide, NOTCH_SLIDE, step)
        ;[s.lift, s.vl] = spring(s.lift, s.vl, s.toLift, s.toLift ? NOTCH_OUT : NOTCH_IN, step)
        ;[s.open, s.vo] = spring(s.open, s.vo, s.toOpen, NOTCH_OPEN, step)
      }
      const done =
        s.toLift === 0 &&
        Math.abs(s.x - s.toX) < 0.05 &&
        Math.abs(s.vx) < 1 &&
        Math.abs(s.wide - s.toWide) < 0.05 &&
        Math.abs(s.lift) < 0.002 &&
        Math.abs(s.vl) < 0.02 &&
        Math.abs(s.open - s.toOpen) < 0.002
      if (done) return rest()
      frame = requestAnimationFrame(tick)
      draw()
    }
    const run = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const measure = () => {
      w = el.clientWidth
      h = el.clientHeight
      const tabs = [...el.querySelectorAll<HTMLElement>(kind.tabs)]
      centers = tabs.map((tab) => tab.offsetLeft + tab.offsetWidth / 2)
      // the button with the name is a bit narrower than the tab
      widths = tabs.map((tab) => (kind.pill ? tab.offsetWidth - 4 : btn * 2))
      if (target >= 0 && centers[target] != null) {
        s.toX = centers[target]
        s.toWide = widths[target]
      }
    }

    go.current = (next) => {
      const from = target
      target = next
      measure()
      s.toOpen = next < 0 ? 0 : 1
      // nothing to animate: first time, bar hidden by the layout, or the person asked for less motion
      if (first || !w || still?.matches) {
        first = false
        if (next >= 0) setIcon(next)
        return rest()
      }
      if (next < 0) return run()
      if (from < 0) {
        // the notch opens already in the right place
        s.x = s.toX
        s.wide = s.toWide
        setIcon(next)
        return run()
      }
      s.toLift = 1
      s.since = 0
      s.swapped = false
      run()
    }

    const ro = new ResizeObserver(() => {
      measure()
      if (!frame) rest()
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(frame)
      go.current = undefined
    }
  }, [on, kind])

  useEffect(() => {
    go.current?.(spot)
  }, [spot, on])

  return { ref, icon }
}
