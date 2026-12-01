import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, UploadCloud, X } from 'lucide-react'
import { cx } from './components'
import { Floating } from './floating'
import { useText } from './i18n'

/* ---------- Moldura do campo: rótulo, ajuda e erro ---------- */
type Shell = { label?: ReactNode; hint?: ReactNode; error?: ReactNode; optional?: boolean }

export function FormField({ label, hint, error, optional, htmlFor, children }: Shell & { htmlFor?: string; children: ReactNode }) {
  const { t } = useText()
  return (
    <div className="bz-ff">
      {label && (
        <label className="bz-ff__label" htmlFor={htmlFor}>
          {label}
          {optional && <span>{t.optional}</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="bz-ff__msg bz-ff__msg--error" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="bz-ff__msg">{hint}</p>
      )}
    </div>
  )
}

/* ---------- Campo de texto ---------- */
type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> &
  Shell & {
    icon?: ReactNode
    trailing?: ReactNode
    /** sm tem 36px de altura, igual ao Select pequeno. */
    size?: 'md' | 'sm'
    /** Letra de largura fixa, para código, chaves e ids. */
    mono?: boolean
  }

/** Aceita `ref`, então funciona com bibliotecas de formulário como o react-hook-form. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, hint, error, optional, icon, trailing, size = 'md', mono, className, id, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FormField label={label} hint={hint} error={error} optional={optional} htmlFor={fid}>
      <div className={cx('bz-input', size === 'sm' && 'bz-input--sm', mono && 'bz-input--mono', !!error && 'bz-input--error', rest.disabled && 'is-disabled', className)}>
        {icon && <span className="bz-input__icon">{icon}</span>}
        <input ref={ref} id={fid} aria-invalid={!!error || undefined} {...rest} />
        {trailing}
      </div>
    </FormField>
  )
})

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & Shell

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, hint, error, optional, className, id, rows = 4, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FormField label={label} hint={hint} error={error} optional={optional} htmlFor={fid}>
      <div className={cx('bz-input bz-input--area', !!error && 'bz-input--error', rest.disabled && 'is-disabled', className)}>
        <textarea ref={ref} id={fid} rows={rows} aria-invalid={!!error || undefined} {...rest} />
      </div>
    </FormField>
  )
})

/* ---------- Lista de escolha ---------- */
/** Tira acentos e caixa para a busca achar "sao" em "São". */
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export type Option<T extends string> = { value: T; label: string; hint?: string; icon?: ReactNode }

export function Select<T extends string>({
  label,
  hint,
  error,
  optional,
  options,
  value,
  onChange,
  placeholder: placeholderProp,
  disabled,
  size = 'md',
  searchable,
}: Shell & {
  options: Option<T>[]
  value: T | null
  onChange: (value: T) => void
  placeholder?: string
  disabled?: boolean
  size?: 'md' | 'sm'
  /** Põe um campo de busca no topo da lista. Para escolher vários itens ou buscar digitando no próprio campo, use o Combobox. */
  searchable?: boolean
}) {
  const { t } = useText()
  const placeholder = placeholderProp ?? t.choose
  const id = useId()
  const anchor = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  // O foco vai em um efeito porque a lista nasce invisível, e elemento invisível não aceita foco.
  useEffect(() => {
    if (open && searchable) search.current?.focus()
  }, [open, searchable])
  const all = options
  const current = all.find((o) => o.value === value)
  const q = plain(query.trim())
  if (searchable && q) options = all.filter((o) => plain(`${o.label} ${o.hint ?? ''}`).includes(q))

  const show = () => {
    setQuery('')
    setActive(Math.max(0, all.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const pick = (o: Option<T>) => {
    onChange(o.value)
    setOpen(false)
    anchor.current?.focus()
  }
  const onKey = (e: KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        show()
      }
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      if (options.length) setActive((a) => (a + step + options.length) % options.length)
    } else if (e.key === 'Enter' || (e.key === ' ' && !searchable)) {
      e.preventDefault()
      if (options[active]) pick(options[active])
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <FormField label={label} hint={hint} error={error} optional={optional} htmlFor={id}>
      <button
        ref={anchor}
        id={id}
        type="button"
        className={cx('bz-input bz-select', size === 'sm' && 'bz-input--sm', !!error && 'bz-input--error', open && 'is-open')}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={typeof label === 'string' ? `${label}: ${current ? current.label : placeholder}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
      >
        {current?.icon && <span className="bz-input__icon">{current.icon}</span>}
        <span className={cx('bz-select__value', !current && 'is-empty')}>{current ? current.label : placeholder}</span>
        <ChevronDown size={16} className="bz-select__chev" />
      </button>
      <Floating open={open} anchor={anchor} onClose={() => setOpen(false)} match className="bz-menu" role="listbox">
        {searchable && (
          <div className="bz-menu__search">
            <input
              ref={search}
              placeholder={t.search}
              aria-label={t.search}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setActive(0)
              }}
              onKeyDown={onKey}
            />
          </div>
        )}
        {searchable && options.length === 0 && <p className="bz-menu__none">{t.noResults}</p>}
        {options.map((o, i) => (
          <button
            key={o.value}
            type="button"
            role="option"
            aria-selected={o.value === value}
            className={cx('bz-menu__item', i === active && 'is-active')}
            onMouseEnter={() => setActive(i)}
            onClick={() => pick(o)}
          >
            {o.icon && <span className="bz-menu__icon">{o.icon}</span>}
            <span className="bz-menu__text">
              {o.label}
              {o.hint && <small>{o.hint}</small>}
            </span>
            {o.value === value && <Check size={15} className="bz-menu__check" />}
          </button>
        ))}
      </Floating>
    </FormField>
  )
}

/* ---------- Caixa de marcar ---------- */
export function Checkbox({
  label,
  hint,
  checked,
  indeterminate,
  onChange,
  disabled,
  'aria-label': ariaLabel,
}: {
  label?: ReactNode
  hint?: ReactNode
  checked: boolean
  indeterminate?: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  'aria-label'?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate
  }, [indeterminate])
  return (
    <label className={cx('bz-check', disabled && 'is-disabled')}>
      <input ref={ref} type="checkbox" checked={checked} disabled={disabled} aria-label={ariaLabel} onChange={(e) => onChange(e.target.checked)} />
      <span className="bz-check__box">{indeterminate ? <Minus size={13} strokeWidth={3.2} /> : <Check size={13} strokeWidth={3.2} />}</span>
      {label && (
        <span className="bz-check__text">
          {label}
          {hint && <small>{hint}</small>}
        </span>
      )}
    </label>
  )
}

/* ---------- Opção única ---------- */
export type RadioOption<T extends string> = { value: T; label: ReactNode; hint?: ReactNode; extra?: ReactNode }

export function RadioGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  variant = 'list',
}: {
  label?: string
  options: RadioOption<T>[]
  value: T
  onChange: (value: T) => void
  /** `cards` mostra cada opção em um cartão, bom para planos e modos. */
  variant?: 'list' | 'cards'
}) {
  const name = useId()
  return (
    <div className={cx('bz-radios', variant === 'cards' && 'bz-radios--cards')} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <label key={o.value} className={cx('bz-radio', o.value === value && 'is-checked')}>
          <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
          <span className="bz-radio__dot" />
          <span className="bz-check__text">
            {o.label}
            {o.hint && <small>{o.hint}</small>}
          </span>
          {o.extra && <span className="bz-radio__extra">{o.extra}</span>}
        </label>
      ))}
    </div>
  )
}

/* ---------- Chave liga e desliga ---------- */
export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
  'aria-label': ariaLabel,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: ReactNode
  hint?: ReactNode
  disabled?: boolean
  'aria-label'?: string
}) {
  const id = useId()
  return (
    <div className={cx('bz-switch', disabled && 'is-disabled')}>
      {label && (
        <label className="bz-check__text" htmlFor={id}>
          {label}
          {hint && <small>{hint}</small>}
        </label>
      )}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        disabled={disabled}
        className="bz-switch__track"
        onClick={() => onChange(!checked)}
      >
        <span className="bz-switch__thumb" />
      </button>
    </div>
  )
}

/* ---------- Controle deslizante ---------- */
export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  format = (v) => String(v),
}: {
  label?: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  format?: (value: number) => string
}) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="bz-slider">
      {label && (
        <div className="bz-slider__head">
          <label htmlFor={id}>{label}</label>
          <b>{format(value)}</b>
        </div>
      )}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        style={{ ['--p' as string]: `${pct}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

/* ---------- Número com mais e menos ---------- */
export function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max = 99,
}: {
  label?: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
}) {
  const { t } = useText()
  return (
    <FormField label={label}>
      <div className="bz-number">
        <button type="button" aria-label={t.decrease} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus size={15} />
        </button>
        <output>{value}</output>
        <button type="button" aria-label={t.increase} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus size={15} />
        </button>
      </div>
    </FormField>
  )
}

/* ---------- Chip ---------- */
export function Chip({
  children,
  icon,
  selected,
  onClick,
  onRemove,
}: {
  children: ReactNode
  icon?: ReactNode
  selected?: boolean
  onClick?: () => void
  onRemove?: () => void
}) {
  const { t } = useText()
  const body = (
    <>
      {icon}
      {children}
    </>
  )
  return (
    <span className={cx('bz-chip', selected && 'is-selected')}>
      {onClick ? (
        <button type="button" className="bz-chip__body" aria-pressed={selected} onClick={onClick}>
          {body}
        </button>
      ) : (
        <span className="bz-chip__body">{body}</span>
      )}
      {onRemove && (
        <button type="button" className="bz-chip__x" aria-label={t.remove} onClick={onRemove}>
          <X size={12} strokeWidth={3} />
        </button>
      )}
    </span>
  )
}

/* ---------- Área de envio de arquivo ---------- */
export function FileDrop({
  title: titleProp,
  hint,
  accept,
  multiple,
  onFiles,
}: {
  title?: string
  hint?: string
  accept?: string
  multiple?: boolean
  onFiles: (files: File[]) => void
}) {
  const { t } = useText()
  const title = titleProp ?? t.dropTitle
  const [over, setOver] = useState(false)
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files])
  }
  return (
    <label
      className={cx('bz-drop', over && 'is-over')}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          if (e.target.files?.length) onFiles([...e.target.files])
          e.target.value = ''
        }}
      />
      <span className="bz-drop__icon">
        <UploadCloud size={20} />
      </span>
      <b>{title}</b>
      {hint && <small>{hint}</small>}
    </label>
  )
}

/* ---------- Calendário ---------- */
/** Letras dos dias da semana no idioma pedido, começando no domingo. */
const weekLetters = (locale: string) => {
  const f = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(2023, 0, 1 + i)))
}
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

/** Chave de um dia no formato aaaa-mm-dd, para usar em `marks`. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function Calendar({
  value,
  onChange,
  marks,
  min,
  range,
}: {
  value: Date | null
  onChange: (date: Date) => void
  /** Dias com bolinha embaixo. A chave é aaaa-mm-dd. */
  marks?: Record<string, 'primary' | 'coral' | 'amber'>
  min?: Date
  /** Pinta um período em vez de um dia só. Usado pelo DateRangePicker. */
  range?: { from: Date | null; to: Date | null }
}) {
  const { t, locale } = useText()
  const today = new Date()
  const [view, setView] = useState(() => {
    const base = value ?? today
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })
  const first = view.getDay()
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  const cells: (Date | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1)),
  ]
  const title = view.toLocaleDateString(locale, { month: 'long', year: 'numeric' })
  const move = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1))
  const floor = min && new Date(min.getFullYear(), min.getMonth(), min.getDate())
  const dayClass = (d: Date) => {
    if (!range) return !!value && sameDay(d, value) && 'is-selected'
    const { from, to } = range
    const start = !!from && sameDay(d, from)
    const end = !!to && sameDay(d, to)
    if (start || end) return cx('is-selected', !!to && start && !end && 'is-start', !!from && end && !start && 'is-end')
    return !!from && !!to && d > from && d < to && 'is-inrange'
  }
  const picked = (d: Date) => (range ? (!!range.from && sameDay(d, range.from)) || (!!range.to && sameDay(d, range.to)) : !!value && sameDay(d, value))

  return (
    <div className="bz-cal">
      <div className="bz-cal__head">
        <button type="button" aria-label={t.prevMonth} onClick={() => move(-1)}>
          <ChevronLeft size={16} />
        </button>
        <b>{title.charAt(0).toUpperCase() + title.slice(1)}</b>
        <button type="button" aria-label={t.nextMonth} onClick={() => move(1)}>
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="bz-cal__grid">
        {weekLetters(locale).map((w, i) => (
          <span key={i} className="bz-cal__week">
            {w}
          </span>
        ))}
        {cells.map((d, i) =>
          d ? (
            <button
              key={i}
              type="button"
              disabled={!!floor && d < floor}
              className={cx('bz-cal__day', sameDay(d, today) && 'is-today', dayClass(d))}
              aria-pressed={picked(d)}
              aria-label={d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })}
              onClick={() => onChange(d)}
            >
              {d.getDate()}
              {marks?.[dayKey(d)] && <i className={`bz-cal__mark bz-cal__mark--${marks[dayKey(d)]}`} />}
            </button>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
    </div>
  )
}

/* ---------- Campo de data ---------- */
export function DatePicker({
  label,
  hint,
  error,
  optional,
  value,
  onChange,
  placeholder: placeholderProp,
  min,
}: Shell & { value: Date | null; onChange: (date: Date) => void; placeholder?: string; min?: Date }) {
  const { t, locale } = useText()
  const placeholder = placeholderProp ?? t.chooseDate
  const id = useId()
  const anchor = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <FormField label={label} hint={hint} error={error} optional={optional} htmlFor={id}>
      <button
        ref={anchor}
        id={id}
        type="button"
        className={cx('bz-input bz-select', !!error && 'bz-input--error', open && 'is-open')}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={typeof label === 'string' ? `${label}: ${value ? value.toLocaleDateString(locale) : placeholder}` : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="bz-input__icon">
          <CalendarDays size={17} />
        </span>
        <span className={cx('bz-select__value', !value && 'is-empty')}>
          {value ? value.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : placeholder}
        </span>
      </button>
      <Floating open={open} anchor={anchor} onClose={() => setOpen(false)} className="bz-pop--pad" role="dialog">
        <Calendar
          value={value}
          min={min}
          onChange={(d) => {
            onChange(d)
            setOpen(false)
            anchor.current?.focus()
          }}
        />
      </Floating>
    </FormField>
  )
}
