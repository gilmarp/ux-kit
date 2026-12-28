import { Fragment, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronRight, ChevronsUpDown, X } from 'lucide-react'
import { Avatar, Delta, cx } from './components'
import { Checkbox } from './forms'
import { useText } from './i18n'
import { TONE_ICON, type ToastTone } from './overlays'

/* ---------- Inline alert ---------- */
export function Alert({
  tone = 'info',
  title,
  children,
  action,
  onClose,
}: {
  tone?: ToastTone
  title?: ReactNode
  children?: ReactNode
  action?: ReactNode
  onClose?: () => void
}) {
  const { t } = useText()
  return (
    <div className={cx('bz-alert', `bz-alert--${tone}`)} role={tone === 'error' ? 'alert' : 'status'}>
      <span className="bz-alert__icon">{TONE_ICON[tone]}</span>
      <div className="bz-alert__text">
        {title && <b>{title}</b>}
        {children && <span>{children}</span>}
      </div>
      {action}
      {onClose && (
        <button type="button" className="bz-alert__x" aria-label={t.close} onClick={onClose}>
          <X size={15} />
        </button>
      )}
    </div>
  )
}

/* ---------- Loading ---------- */
export function Spinner({ size = 20, label }: { size?: number; label?: string }) {
  const { t } = useText()
  return <span className="bz-spinner" role="status" aria-label={label ?? t.loading} style={{ width: size, height: size }} />
}

export function Skeleton({
  width = '100%',
  height = 14,
  radius = 8,
  circle,
  style,
}: {
  width?: number | string
  height?: number | string
  radius?: number
  circle?: boolean
  style?: CSSProperties
}) {
  return <span className="bz-skel" aria-hidden style={{ width: circle ? height : width, height, borderRadius: circle ? '50%' : radius, ...style }} />
}

/* ---------- Empty state ---------- */
export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="bz-empty">
      {icon && <span className="bz-empty__icon">{icon}</span>}
      <b>{title}</b>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

/* ---------- Small parts ---------- */
export function Divider({ label }: { label?: string }) {
  return (
    <div className="bz-divider" role="separator">
      {label && <span>{label}</span>}
    </div>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="bz-kbd">{children}</kbd>
}

export function AvatarGroup({ names, max = 4, size = 32 }: { names: string[]; max?: number; size?: number }) {
  const rest = names.length - max
  return (
    <span className="bz-avatars">
      {names.slice(0, max).map((n) => (
        <Avatar key={n} name={n} size={size} />
      ))}
      {rest > 0 && (
        <span className="bz-avatars__more" style={{ width: size, height: size }}>
          +{rest}
        </span>
      )}
    </span>
  )
}

/* ---------- Number card ---------- */
export function StatCard({
  label,
  value,
  delta,
  caption,
  icon,
  children,
}: {
  label: string
  value: ReactNode
  delta?: number
  caption?: string
  icon?: ReactNode
  /** Free space at the right, for example for a Sparkline. */
  children?: ReactNode
}) {
  return (
    <div className="bz-card bz-stat">
      <div className="bz-stat__top">
        {icon && <span className="bz-stat__icon">{icon}</span>}
        <span>{label}</span>
      </div>
      <div className="bz-stat__row">
        <div>
          <strong>{value}</strong>
          <div className="bz-stat__meta">
            {delta != null && <Delta value={delta} />}
            {caption && <small>{caption}</small>}
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}

/* ---------- List ---------- */
export function List({ children, divided = true }: { children: ReactNode; divided?: boolean }) {
  return <ul className={cx('bz-list', divided && 'bz-list--divided')}>{children}</ul>
}

export function ListItem({
  leading,
  title,
  text,
  trailing,
  onClick,
}: {
  leading?: ReactNode
  title: ReactNode
  text?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
}) {
  const body = (
    <>
      {leading && <span className="bz-list__lead">{leading}</span>}
      <span className="bz-list__text">
        <b>{title}</b>
        {text && <small>{text}</small>}
      </span>
    </>
  )
  return (
    <li className="bz-list__item">
      {onClick ? (
        <button type="button" className="bz-list__main" onClick={onClick}>
          {body}
        </button>
      ) : (
        <div className="bz-list__main">{body}</div>
      )}
      {trailing && <span className="bz-list__trail">{trailing}</span>}
    </li>
  )
}

/* ---------- Timeline ---------- */
export type TimelineItem = { id: string; title: ReactNode; text?: ReactNode; time?: string; tone?: 'primary' | 'coral' | 'amber' | 'neutral'; icon?: ReactNode }

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="bz-timeline">
      {items.map((it) => (
        <li key={it.id} className={cx('bz-timeline__item', `bz-timeline__item--${it.tone ?? 'primary'}`)}>
          <span className="bz-timeline__dot">{it.icon}</span>
          <div>
            <div className="bz-timeline__head">
              <b>{it.title}</b>
              {it.time && <small>{it.time}</small>}
            </div>
            {it.text && <p>{it.text}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

/* ---------- Table ---------- */
export type Column<R> = {
  id: string
  header: ReactNode
  cell: (row: R) => ReactNode
  /** Pass a compare function to make the column sortable. */
  sort?: (a: R, b: R) => number
  align?: 'left' | 'right' | 'center'
  width?: number | string
}

export function Table<R>({
  columns,
  rows,
  rowKey,
  selected,
  onSelectedChange,
  onRowClick,
  activeKey,
  empty,
  dense,
  page,
  pageSize,
  stickyHeader,
  stickyTop = 0,
  expand,
}: {
  columns: Column<R>[]
  rows: R[]
  rowKey: (row: R) => string
  /** Pass `selected` and `onSelectedChange` to turn on the selection column. */
  selected?: string[]
  onSelectedChange?: (keys: string[]) => void
  onRowClick?: (row: R) => void
  activeKey?: string | null
  empty?: ReactNode
  dense?: boolean
  /** With `page` and `pageSize` the table sorts everything and shows only the page you ask for. */
  page?: number
  pageSize?: number
  /**
   * Keeps the header at the top of the window while the page scrolls. On a wide screen the table no longer
   * scrolls sideways; on a narrow screen the side scroll is back and the header scrolls with the table.
   */
  stickyHeader?: boolean
  /** With `expand` each row gets an arrow that opens the details under it. */
  expand?: (row: R) => ReactNode
  /** Extra distance from the top, in px. The space of the StickyBar is already taken into account. */
  stickyTop?: number
}) {
  const { t } = useText()
  const [sort, setSort] = useState<{ id: string; dir: 1 | -1 } | null>(null)
  const [opened, setOpened] = useState<string[]>([])
  const span = columns.length + (expand ? 1 : 0) + (selected && onSelectedChange ? 1 : 0)

  const sorted = useMemo(() => {
    const col = sort && columns.find((c) => c.id === sort.id)
    const fn = col?.sort
    const all = sort && fn ? [...rows].sort((a, b) => fn(a, b) * sort.dir) : rows
    return page && pageSize ? all.slice((page - 1) * pageSize, page * pageSize) : all
  }, [rows, sort, columns, page, pageSize])

  const selectable = !!selected && !!onSelectedChange
  const keys = sorted.map(rowKey)
  const picked = selectable ? keys.filter((k) => selected.includes(k)) : []
  const all = keys.length > 0 && picked.length === keys.length

  const toggleAll = () => {
    if (!selectable) return
    const others = selected.filter((k) => !keys.includes(k))
    onSelectedChange(all ? others : [...others, ...keys])
  }
  const toggle = (k: string) => {
    if (!selectable) return
    onSelectedChange(selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k])
  }
  const cycle = (id: string) => setSort((s) => (s?.id !== id ? { id, dir: 1 } : s.dir === 1 ? { id, dir: -1 } : null))

  return (
    <div className={cx('bz-table-wrap', stickyHeader && 'bz-table-wrap--sticky')} style={stickyHeader && stickyTop ? ({ '--bz-table-top': `${stickyTop}px` } as CSSProperties) : undefined}>
      <table className={cx('bz-table', dense && 'bz-table--dense')}>
        <thead>
          <tr>
            {expand && <th style={{ width: 40 }} />}
            {selectable && (
              <th style={{ width: 44 }}>
                <Checkbox checked={all} indeterminate={!all && picked.length > 0} onChange={toggleAll} aria-label={t.selectAll} />
              </th>
            )}
            {columns.map((c) => (
              <th
                key={c.id}
                style={{ width: c.width, textAlign: c.align }}
                aria-sort={sort?.id === c.id ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}
              >
                {c.sort ? (
                  <button type="button" className="bz-table__sort" onClick={() => cycle(c.id)}>
                    {c.header}
                    {sort?.id === c.id ? sort.dir === 1 ? <ArrowUp size={13} /> : <ArrowDown size={13} /> : <ChevronsUpDown size={13} />}
                  </button>
                ) : (
                  c.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => {
            const k = rowKey(r)
            const isOpen = opened.includes(k)
            return (
              <Fragment key={k}>
              <tr
                className={cx(onRowClick && 'is-clickable', k === activeKey && 'is-active', selectable && selected.includes(k) && 'is-selected')}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
              >
                {expand && (
                  <td onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className={cx('bz-table__toggle', isOpen && 'is-open')}
                      aria-expanded={isOpen}
                      aria-label={isOpen ? t.collapseRow : t.expandRow}
                      onClick={() => setOpened((o) => (isOpen ? o.filter((x) => x !== k) : [...o, k]))}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </td>
                )}
                {selectable && (
                  <td onClick={(e) => e.stopPropagation()}>
                    <Checkbox checked={selected.includes(k)} onChange={() => toggle(k)} aria-label={t.selectRow} />
                  </td>
                )}
                {columns.map((c) => (
                  <td key={c.id} style={{ textAlign: c.align }}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
              {expand && isOpen && (
                <tr className="bz-table__detail">
                  <td colSpan={span}>{expand(r)}</td>
                </tr>
              )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
      {rows.length === 0 && empty}
    </div>
  )
}
