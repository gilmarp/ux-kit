import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { CalendarRange, Check, ChevronDown, Clock, X } from 'lucide-react'
import { cx } from './components'
import { Floating } from './floating'
import { Calendar, FormField, type Option } from './forms'
import { useText } from './i18n'

type Shell = { label?: ReactNode; hint?: ReactNode; error?: ReactNode; optional?: boolean }

/** Takes out accents and case, so the search finds "São" with "sao". */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/* ---------- Field with search ---------- */
type ComboBase<T extends string> = Shell & {
  options: Option<T>[]
  placeholder?: string
  icon?: ReactNode
  disabled?: boolean
  /** Text shown when the search finds nothing. */
  emptyText?: string
}

function ComboCore<T extends string>({
  label,
  hint,
  error,
  optional,
  options,
  placeholder,
  icon,
  disabled,
  emptyText,
  values,
  multiple,
  onPick,
  onRemove,
  onClear,
}: ComboBase<T> & { values: T[]; multiple: boolean; onPick: (value: T) => void; onRemove: (value: T) => void; onClear: () => void }) {
  const { t } = useText()
  const id = useId()
  const anchor = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const single = !multiple ? options.find((o) => o.value === values[0]) : undefined
  const q = fold(query.trim())
  const found = q ? options.filter((o) => fold(`${o.label} ${o.hint ?? ''}`).includes(q)) : options

  useEffect(() => {
    list.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const close = () => {
    setOpen(false)
    setQuery('')
  }
  const pick = (o: Option<T>) => {
    onPick(o.value)
    setQuery('')
    if (multiple) input.current?.focus()
    else setOpen(false)
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return setOpen(true)
      if (found.length) setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length)
    } else if (e.key === 'Enter' && open && found[active]) {
      e.preventDefault()
      pick(found[active])
    } else if (e.key === 'Backspace' && !query && values.length) {
      if (multiple) onRemove(values[values.length - 1])
      else onClear()
    } else if (e.key === 'Tab') {
      close()
    }
  }

  return (
    <FormField label={label} hint={hint} error={error} optional={optional} htmlFor={id}>
      <div
        ref={anchor}
        className={cx('bz-input bz-combo', multiple && 'bz-combo--multi', !!error && 'bz-input--error', open && 'is-open', disabled && 'is-disabled')}
        onMouseDown={(e) => {
          if (e.target !== input.current) e.preventDefault()
          input.current?.focus()
          if (!disabled) setOpen(true)
        }}
      >
        {icon && <span className="bz-input__icon">{icon}</span>}
        {multiple &&
          values.map((v) => {
            const o = options.find((x) => x.value === v)
            return (
              <span key={v} className="bz-combo__tag">
                {o?.label ?? v}
                <button type="button" aria-label={`${t.remove} ${o?.label ?? v}`} tabIndex={-1} onClick={() => onRemove(v)}>
                  <X size={12} />
                </button>
              </span>
            )
          })}
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-invalid={!!error || undefined}
          autoComplete="off"
          disabled={disabled}
          value={open || multiple ? query : (single?.label ?? '')}
          placeholder={multiple && values.length ? '' : single && open ? single.label : (placeholder ?? t.search)}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setActive(0)}
          onKeyDown={onKey}
        />
        {!multiple && single && !disabled ? (
          <button type="button" className="bz-combo__clear" aria-label={t.clear} tabIndex={-1} onClick={onClear}>
            <X size={14} />
          </button>
        ) : (
          <ChevronDown size={16} className="bz-select__chev" />
        )}
      </div>
      <Floating open={open} anchor={anchor} onClose={close} match className="bz-menu" role="listbox">
        <div ref={list}>
          {found.map((o, i) => {
            const on = values.includes(o.value)
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={on}
                tabIndex={-1}
                className={cx('bz-menu__item', i === active && 'is-active')}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => (multiple && on ? onRemove(o.value) : pick(o))}
              >
                {o.icon && <span className="bz-menu__icon">{o.icon}</span>}
                <span className="bz-menu__text">
                  {o.label}
                  {o.hint && <small>{o.hint}</small>}
                </span>
                {on && <Check size={15} className="bz-menu__check" />}
              </button>
            )
          })}
          {!found.length && <p className="bz-combo__empty">{emptyText ?? t.noResults}</p>}
        </div>
      </Floating>
    </FormField>
  )
}

/** Choice field with search. For long lists, where Select is hard to use. */
export function Combobox<T extends string>({ value, onChange, ...rest }: ComboBase<T> & { value: T | null; onChange: (value: T | null) => void }) {
  return <ComboCore {...rest} multiple={false} values={value ? [value] : []} onPick={onChange} onRemove={() => onChange(null)} onClear={() => onChange(null)} />
}

/** The same as Combobox, but it takes several items, which become tags inside the field. */
export function MultiCombobox<T extends string>({ value, onChange, ...rest }: ComboBase<T> & { value: T[]; onChange: (value: T[]) => void }) {
  return (
    <ComboCore
      {...rest}
      multiple
      values={value}
      onPick={(v) => !value.includes(v) && onChange([...value, v])}
      onRemove={(v) => onChange(value.filter((x) => x !== v))}
      onClear={() => onChange([])}
    />
  )
}

/* ---------- Date range ---------- */
export type DateRange = { from: Date | null; to: Date | null }

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export function DateRangePicker({
  label,
  hint,
  error,
  optional,
  value,
  onChange,
  placeholder,
  min,
  presets = true,
}: Shell & {
  value: DateRange
  onChange: (range: DateRange) => void
  placeholder?: string
  min?: Date
  /** Shows the shortcuts "Today", "Last 7 days" and others. */
  presets?: boolean
}) {
  const { t, locale } = useText()
  const id = useId()
  const anchor = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  // While the person is picking, the range stays here and only goes out when it has a start and an end.
  const [draft, setDraft] = useState<DateRange>(value)

  const fmt = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  const text = value.from && value.to ? `${fmt(value.from)} – ${fmt(value.to)}` : (placeholder ?? t.chooseRange)

  const finish = (range: DateRange) => {
    onChange(range)
    setOpen(false)
    anchor.current?.focus()
  }
  const pickDay = (d: Date) => {
    if (!draft.from || draft.to) return setDraft({ from: d, to: null })
    finish(d < draft.from ? { from: d, to: draft.from } : { from: draft.from, to: d })
  }
  const today = startOfDay(new Date())
  const shortcuts: [string, DateRange][] = [
    [t.today, { from: today, to: today }],
    [t.last7, { from: addDays(today, -6), to: today }],
    [t.last30, { from: addDays(today, -29), to: today }],
    [t.thisMonth, { from: new Date(today.getFullYear(), today.getMonth(), 1), to: new Date(today.getFullYear(), today.getMonth() + 1, 0) }],
  ]

  return (
    <FormField label={label} hint={hint} error={error} optional={optional} htmlFor={id}>
      <button
        ref={anchor}
        id={id}
        type="button"
        className={cx('bz-input bz-select', !!error && 'bz-input--error', open && 'is-open')}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={typeof label === 'string' ? `${label}: ${text}` : undefined}
        onClick={() => {
          setDraft(value)
          setOpen((o) => !o)
        }}
      >
        <span className="bz-input__icon">
          <CalendarRange size={17} />
        </span>
        <span className={cx('bz-select__value', !(value.from && value.to) && 'is-empty')}>{text}</span>
      </button>
      <Floating open={open} anchor={anchor} onClose={() => setOpen(false)} className="bz-pop--pad bz-range" role="dialog">
        {presets && (
          <div className="bz-range__presets">
            {shortcuts.map(([name, range]) => (
              <button key={name} type="button" className="bz-menu__item" onClick={() => finish(range)}>
                {name}
              </button>
            ))}
          </div>
        )}
        <div>
          <Calendar value={draft.from} range={draft} min={min} onChange={pickDay} />
          <div className="bz-range__foot">
            <span>
              {t.from} <b>{draft.from ? fmt(draft.from) : '…'}</b>
            </span>
            <span>
              {t.to} <b>{draft.to ? fmt(draft.to) : '…'}</b>
            </span>
          </div>
        </div>
      </Floating>
    </FormField>
  )
}

/* ---------- Time ---------- */
const two = (n: number) => String(n).padStart(2, '0')

export function TimePicker({
  label,
  hint,
  error,
  optional,
  value,
  onChange,
  placeholder,
  step = 5,
}: Shell & {
  /** Time in the format HH:MM, from 00:00 to 23:59. */
  value: string | null
  onChange: (value: string) => void
  placeholder?: string
  /** Minutes between one item of the list and the next. */
  step?: number
}) {
  const { t } = useText()
  const id = useId()
  const anchor = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [h, m] = value ? value.split(':').map(Number) : [null, null]
  const minutes = Array.from({ length: Math.ceil(60 / step) }, (_, i) => i * step)

  useEffect(() => {
    if (!open) return
    box.current?.querySelectorAll('[aria-pressed="true"]').forEach((el) => el.scrollIntoView({ block: 'center' }))
  }, [open])

  return (
    <FormField label={label} hint={hint} error={error} optional={optional} htmlFor={id}>
      <button
        ref={anchor}
        id={id}
        type="button"
        className={cx('bz-input bz-select', !!error && 'bz-input--error', open && 'is-open')}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={typeof label === 'string' ? `${label}: ${value ?? placeholder ?? t.chooseTime}` : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="bz-input__icon">
          <Clock size={17} />
        </span>
        <span className={cx('bz-select__value', !value && 'is-empty')}>{value ?? placeholder ?? t.chooseTime}</span>
      </button>
      <Floating open={open} anchor={anchor} onClose={() => setOpen(false)} className="bz-time" role="dialog">
        <div ref={box} className="bz-time__cols">
          <div className="bz-time__col" role="group" aria-label={t.hour}>
            <span>{t.hour}</span>
            {Array.from({ length: 24 }, (_, i) => (
              <button key={i} type="button" aria-pressed={i === h} onClick={() => onChange(`${two(i)}:${two(m ?? 0)}`)}>
                {two(i)}
              </button>
            ))}
          </div>
          <div className="bz-time__col" role="group" aria-label={t.minute}>
            <span>{t.minute}</span>
            {minutes.map((i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === m}
                onClick={() => {
                  onChange(`${two(h ?? 0)}:${two(i)}`)
                  setOpen(false)
                  anchor.current?.focus()
                }}
              >
                {two(i)}
              </button>
            ))}
          </div>
        </div>
      </Floating>
    </FormField>
  )
}
