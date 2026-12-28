import { useText } from './i18n'
import { useId, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeftRight, ChevronDown, Star } from 'lucide-react'

export const cx = (...parts: (string | false | undefined | null)[]) => parts.filter(Boolean).join(' ')

/* ---------- Button ---------- */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'dark' | 'primary' | 'soft' | 'ghost' | 'outline' | 'danger'
  size?: 'md' | 'sm'
  /** Shows the loading spinner and blocks the click. */
  loading?: boolean
  block?: boolean
  icon?: ReactNode
}

export function Button({ variant = 'dark', size = 'md', block, icon, loading, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={cx('bz-btn', `bz-btn--${variant}`, size === 'sm' && 'bz-btn--sm', block && 'bz-btn--block', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className="bz-spinner" style={{ width: 16, height: 16 }} /> : icon}
      {children}
    </button>
  )
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  dot?: boolean
  /** md is 40px, sm is 34px and xs is 28px. */
  size?: 'md' | 'sm' | 'xs'
  /** ghost has no background and no border, good for actions in table rows. */
  variant?: 'default' | 'ghost'
  /** Puts the loading spinner in place of the icon and blocks the click. */
  loading?: boolean
}

export function IconButton({ dot, size = 'md', variant = 'default', loading, className, children, disabled, ...rest }: IconButtonProps) {
  const spin = size === 'xs' ? 14 : 16
  return (
    <button
      type="button"
      className={cx('bz-iconbtn', size !== 'md' && `bz-iconbtn--${size}`, variant === 'ghost' && 'bz-iconbtn--ghost', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className="bz-spinner" style={{ width: spin, height: spin }} /> : children}
      {dot && <span className="bz-iconbtn__dot" />}
    </button>
  )
}

/* ---------- Badge ---------- */
export type Tone = 'primary' | 'coral' | 'amber' | 'neutral' | 'dark' | 'solid-coral' | 'glass'

export function Badge({ tone = 'primary', dot, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={cx('bz-badge', `bz-badge--${tone}`)}>
      {dot && <span className="bz-badge__dot" />}
      {children}
    </span>
  )
}

/** Change in %, green when it goes up and coral when it goes down. */
export function Delta({ value, suffix = '%', plain }: { value: number; suffix?: string; plain?: boolean }) {
  const { locale } = useText()
  const text = `${value > 0 ? '+' : ''}${value.toLocaleString(locale)}${suffix}`
  return <span className={cx('bz-delta', value < 0 && 'bz-delta--down', plain && 'bz-delta--plain')}>{text}</span>
}

/* ---------- Card ---------- */
type CardProps = {
  variant?: 'glass' | 'dark'
  flush?: boolean
  title?: ReactNode
  /** With `collapsible`, it shows under the title only while the card is open. */
  subtitle?: ReactNode
  /** With `collapsible`, it stays at the right of the header, outside the open and close button. */
  action?: ReactNode
  className?: string
  style?: CSSProperties
  children?: ReactNode
  /** The card opens and closes with a click on the header. The content is mounted only the first time it opens, and stays mounted after that. */
  collapsible?: boolean
  /** Shown in place of the content while the card is closed. */
  summary?: ReactNode
  defaultOpen?: boolean
  /** Pass `open` and `onOpenChange` to control it from outside. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function Card({
  variant = 'glass',
  flush,
  title,
  subtitle,
  action,
  className,
  style,
  children,
  collapsible,
  summary,
  defaultOpen = false,
  open: controlled,
  onOpenChange,
}: CardProps) {
  const [inner, setInner] = useState(defaultOpen)
  const open = controlled ?? inner
  const [everOpen, setEverOpen] = useState(open)
  if (open && !everOpen) setEverOpen(true)
  const bodyId = useId()
  const cls = cx('bz-card', variant === 'dark' && 'bz-card--dark', flush && 'bz-card--flush', className)

  if (collapsible) {
    const toggle = () => {
      if (controlled === undefined) setInner(!open)
      onOpenChange?.(!open)
    }
    return (
      <section className={cx(cls, 'bz-fold', open && 'is-open')} style={style}>
        <header className="bz-fold__head">
          <button type="button" className="bz-fold__toggle" aria-expanded={open} aria-controls={bodyId} onClick={toggle}>
            <span className="bz-fold__text">
              {title && <span className="bz-card__title">{title}</span>}
              {open ? subtitle && <span className="bz-card__sub">{subtitle}</span> : summary && <span className="bz-fold__summary">{summary}</span>}
            </span>
            <ChevronDown size={18} className="bz-fold__arrow" />
          </button>
          {action && <div className="bz-fold__action">{action}</div>}
        </header>
        <div id={bodyId} className="bz-fold__body" hidden={!open}>
          {everOpen && children}
        </div>
      </section>
    )
  }

  return (
    <section className={cls} style={style}>
      {(title || action) && (
        <header className="bz-card__head">
          <div>
            {title && <h3 className="bz-card__title">{title}</h3>}
            {subtitle && <p className="bz-card__sub">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

/* ---------- Navigation ---------- */
export type TabItem<T extends string> = { id: T; label: string; icon?: ReactNode }

export function NavTabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: TabItem<T>[]
  value: T
  onChange: (id: T) => void
}) {
  return (
    <nav className="bz-tabs" role="tablist">
      {items.map((it) => (
        <button key={it.id} type="button" role="tab" aria-selected={it.id === value} className="bz-tab" onClick={() => onChange(it.id)}>
          {it.icon}
          {it.label}
        </button>
      ))}
    </nav>
  )
}

export type SegItem<T extends string> = { id: T; label: string; count?: number }

export function Segmented<T extends string>({
  items,
  value,
  onChange,
}: {
  items: SegItem<T>[]
  value: T
  onChange: (id: T) => void
}) {
  return (
    <div className="bz-seg">
      {items.map((it) => (
        <button key={it.id} type="button" className="bz-seg__item" aria-pressed={it.id === value} onClick={() => onChange(it.id)}>
          {it.label}
          {it.count != null && <span className="bz-seg__count">{it.count}</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------- Flip counter ---------- */
export function FlipCounter({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <div className="bz-flip" aria-label={`${label}: ${value}`}>
      <div className="bz-flip__label">{label}</div>
      <div className="bz-flip__row" aria-hidden>
        {value.split('').map((ch, i) =>
          /[0-9A-Za-z%]/.test(ch) ? (
            <span key={`${i}${ch}`} className="bz-flip__tile" style={{ animationDelay: `${i * 70}ms` }}>
              {ch}
            </span>
          ) : (
            <span key={`${i}${ch}`} className="bz-flip__sep">
              {ch}
            </span>
          ),
        )}
      </div>
      {caption && <div className="bz-flip__caption">{caption}</div>}
    </div>
  )
}

/* ---------- Search bar ---------- */
export function SearchBar({ children, count, action }: { children: ReactNode; count?: string; action?: ReactNode }) {
  return (
    <div className="bz-search" role="search">
      {children}
      {count && <span className="bz-search__count">{count}</span>}
      {action}
    </div>
  )
}

export function Field({ icon, label, value, chevron }: { icon: ReactNode; label: string; value: string; chevron?: boolean }) {
  return (
    <button type="button" className="bz-field">
      <span className="bz-field__icon">{icon}</span>
      <span className="bz-field__text">
        <span className="bz-field__label">{label}</span>
        <span className="bz-field__value">{value}</span>
      </span>
      {chevron && <ChevronDown size={16} className="bz-field__chev" />}
    </button>
  )
}

export function SwapButton() {
  const { t } = useText()
  return (
    <button type="button" className="bz-search__swap" aria-label={t.swap}>
      <ArrowLeftRight size={13} />
    </button>
  )
}

/* ---------- Drawn avatar ---------- */
const HAIR = [
  'M7 24c-1-10 5-18 13-18s14 8 13 18l-1 12H8z',
  'M9 19c0-8 5-13 11-13s11 5 11 13c-2-4-5-6-11-6s-9 2-11 6z',
  'M8 21c-1-9 4-15 12-15s13 6 12 15c-1 5-2 9-2 13H10c0-4-1-8-2-13z',
]
const FRINGE = [
  'M12.5 18.500c1.5-5 5.5-7.5 10-6.5 3 .7 5 3 5.2 6.5-4-3.2-9-3.8-15.2 0z',
  'M12.5 17c2-3.5 5-5 8.5-4.5 3.5.5 6 2.5 6.5 5.5-5-2.5-9.5-2.8-15-1z',
  'M12.3 19c.5-5 4-7.5 8-7.500s7.2 2.5 7.5 7.500c-2-3-4.5-4.5-7.5-4.500s-5.8 1.5-8 4.500z',
]

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const seed = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 3
  return (
    <svg className="bz-avatar" width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={name}>
      <rect width="40" height="40" fill="#f3ece6" />
      <path d={HAIR[seed]} fill="#16292d" />
      <path d="M8 41c1-7.5 6-10 12-10s11 2.5 12 10z" fill="#fff" stroke="#16292d" strokeWidth="1.2" />
      <ellipse cx="20" cy="20.5" rx="7.3" ry="8.3" fill="#fff" stroke="#16292d" strokeWidth="1.2" />
      <path d={FRINGE[seed]} fill="#16292d" />
      <circle cx="17.2" cy="21.5" r="0.9" fill="#16292d" />
      <circle cx="22.8" cy="21.5" r="0.9" fill="#16292d" />
      <path d="M17.8 25c1.4 1.2 3 1.2 4.4 0" fill="none" stroke="#16292d" strokeWidth="1" strokeLinecap="round" />
    </svg>
  )
}

/* ---------- Progress ---------- */
export function ProgressBar({ value, tone }: { value: number; tone?: 'amber' | 'mint' | 'white' }) {
  return (
    <div className={cx('bz-bar', tone && `bz-bar--${tone}`)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="bz-bar__fill" style={{ width: `${value}%` }} />
    </div>
  )
}

/** Bar made of blocks. The last filled blocks are darker, and the alert paints the last one in coral. */
export function SegmentBar({ value, segments = 20, alert }: { value: number; segments?: number; alert?: boolean }) {
  const filled = Math.round((value / 100) * segments)
  return (
    <div className="bz-segbar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      {Array.from({ length: segments }, (_, i) => {
        let bg: string | undefined
        if (i < filled) {
          const t = i / Math.max(1, segments - 1)
          bg = t > 0.72 ? 'var(--bz-primary-800)' : t > 0.4 ? 'var(--bz-primary-600)' : 'var(--bz-primary-400)'
          if (alert && i === filled - 1) bg = 'var(--bz-coral)'
        }
        return <span key={i} className="bz-segbar__cell" style={bg ? { background: bg } : undefined} />
      })}
    </div>
  )
}

export function Ring({ value, size = 84, stroke = 8, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const { locale } = useText()
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  // each ring has its own id, so two rings on the same page do not share the gradient
  const grad = 'bz-ring-' + useId().replace(/:/g, '')
  return (
    <div className="bz-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <defs>
          <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f1c04f" />
            <stop offset="1" stopColor="var(--bz-primary-300)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.16)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${grad})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(value / 100) * c} ${c}`}
        />
      </svg>
      <div className="bz-ring__text">
        <span className="bz-ring__value">{value.toLocaleString(locale)}%</span>
        {label && <span className="bz-ring__label">{label}</span>}
      </div>
    </div>
  )
}

export function Stars({ value, size = 12 }: { value: number; size?: number }) {
  const { t } = useText()
  return (
    <span className="bz-stars" aria-label={t.stars(value)}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={size} fill={i < Math.round(value) ? 'currentColor' : 'none'} strokeWidth={i < Math.round(value) ? 0 : 1.5} />
      ))}
    </span>
  )
}

export function Legend({ color, label, line }: { color: string; label: string; line?: 'solid' | 'dashed' }) {
  return (
    <span className="bz-legend">
      {line ? (
        <span className={cx('bz-legend__line', line === 'dashed' && 'bz-legend__line--dashed')} style={{ borderColor: color }} />
      ) : (
        <span className="bz-legend__dot" style={{ background: color }} />
      )}
      {label}
    </span>
  )
}
