import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, Info, Search, X, XCircle } from 'lucide-react'
import { Button, cx } from './components'
import { useText } from './i18n'
import { Floating, useFloating, type Placement } from './floating'

/* ---------- Base das janelas: fundo escuro, Esc, foco e trava de rolagem ---------- */
let locks = 0

function useOverlay(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    if (!open) return
    const last = document.activeElement as HTMLElement | null
    ref.current?.focus()
    locks += 1
    document.body.style.overflow = 'hidden'
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab' || !ref.current) return
      // Mantém o foco dentro da janela.
      const items = ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),textarea,select,[tabindex="0"]')
      if (!items.length) return
      const first = items[0]
      const end = items[items.length - 1]
      const inside = ref.current.contains(document.activeElement)
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        e.preventDefault()
        end.focus()
      } else if (!e.shiftKey && document.activeElement === end) {
        e.preventDefault()
        first.focus()
      } else if (!inside && !(document.activeElement as HTMLElement | null)?.closest('.bz-pop')) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      locks -= 1
      if (locks === 0) document.body.style.overflow = ''
      last?.focus?.()
    }
  }, [open])

  return ref
}

type WindowProps = {
  open: boolean
  onClose: () => void
  title?: ReactNode
  subtitle?: ReactNode
  footer?: ReactNode
  children?: ReactNode
}

function Head({ id, title, subtitle, onClose }: { id: string; title?: ReactNode; subtitle?: ReactNode; onClose: () => void }) {
  const { t } = useText()
  return (
    <header className="bz-win__head">
      <div>
        {title && (
          <h2 id={id} className="bz-win__title">
            {title}
          </h2>
        )}
        {subtitle && <p className="bz-card__sub">{subtitle}</p>}
      </div>
      <button type="button" className="bz-win__x" aria-label={t.close} onClick={onClose}>
        <X size={17} />
      </button>
    </header>
  )
}

/* ---------- Janela modal ---------- */
export function Modal({ open, onClose, title, subtitle, footer, size = 'md', children }: WindowProps & { size?: 'sm' | 'md' | 'lg' | 'xl' | 'full' }) {
  const ref = useOverlay(open, onClose)
  const id = useId()
  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div className="bz-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={cx('bz-modal', `bz-modal--${size}`)} role="dialog" aria-modal="true" aria-labelledby={title ? id : undefined} tabIndex={-1}>
        <Head id={id} title={title} subtitle={subtitle} onClose={onClose} />
        <div className="bz-win__body">{children}</div>
        {footer && <footer className="bz-win__foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

/* ---------- Gaveta lateral ---------- */
export function Drawer({ open, onClose, title, subtitle, footer, width = 420, children }: WindowProps & { width?: number }) {
  const ref = useOverlay(open, onClose)
  const id = useId()
  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div className="bz-overlay bz-overlay--side" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="bz-drawer" style={{ width }} role="dialog" aria-modal="true" aria-labelledby={title ? id : undefined} tabIndex={-1}>
        <Head id={id} title={title} subtitle={subtitle} onClose={onClose} />
        <div className="bz-win__body">{children}</div>
        {footer && <footer className="bz-win__foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

/* ---------- Menu suspenso ---------- */
export type MenuItem = { id: string; label: string; icon?: ReactNode; hint?: string; danger?: boolean; divider?: boolean; onSelect?: () => void }

export function Menu({
  trigger,
  items,
  placement = 'bottom-end',
  header,
}: {
  /** O elemento que abre o menu, em geral um Button ou IconButton. */
  trigger: ReactNode
  items: MenuItem[]
  placement?: Placement
  header?: ReactNode
}) {
  const anchor = useRef<HTMLSpanElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
  }, [open])

  const close = () => {
    setOpen(false)
    anchor.current?.querySelector<HTMLElement>('button,a')?.focus()
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const list = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    const i = list.indexOf(document.activeElement as HTMLElement)
    const next = e.key === 'ArrowDown' ? i + 1 : i - 1
    list[(next + list.length) % list.length]?.focus()
  }

  return (
    <>
      <span
        ref={anchor}
        className="bz-anchor"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
      >
        {trigger}
      </span>
      <Floating open={open} anchor={anchor} onClose={() => setOpen(false)} placement={placement} className="bz-menu" role="menu">
        <div onKeyDown={onKey} onClick={(e) => e.stopPropagation()} ref={list}>
          {header && <div className="bz-menu__head">{header}</div>}
          {items.map((it) => (
            <div key={it.id}>
              {it.divider && <hr className="bz-menu__hr" />}
              <button
                type="button"
                role="menuitem"
                className={cx('bz-menu__item', it.danger && 'is-danger')}
                onClick={() => {
                  close()
                  it.onSelect?.()
                }}
              >
                {it.icon && <span className="bz-menu__icon">{it.icon}</span>}
                <span className="bz-menu__text">{it.label}</span>
                {it.hint && <small>{it.hint}</small>}
              </button>
            </div>
          ))}
        </div>
      </Floating>
    </>
  )
}

/* ---------- Caixa flutuante com conteúdo livre ---------- */
export function Popover({
  trigger,
  placement = 'bottom-end',
  width = 320,
  children,
}: {
  trigger: ReactNode
  placement?: Placement
  width?: number
  children: ReactNode | ((close: () => void) => ReactNode)
}) {
  const anchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <span
        ref={anchor}
        className="bz-anchor"
        onClick={(e) => {
          // igual ao Menu, o clique não chega na linha da tabela que estiver em volta
          e.stopPropagation()
          setOpen((o) => !o)
        }}
      >
        {trigger}
      </span>
      <Floating open={open} anchor={anchor} onClose={close} placement={placement} className="bz-pop--pad" role="dialog">
        {/* o clique de dentro também não chega em quem está em volta do gatilho */}
        <div style={{ width, maxWidth: 'calc(100vw - 48px)' }} onClick={(e) => e.stopPropagation()}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      </Floating>
    </>
  )
}

/* ---------- Dica ao passar o mouse ---------- */
export function Tooltip({ label, placement = 'top', children }: { label: ReactNode; placement?: Placement; children: ReactNode }) {
  const anchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const ref = useFloating(open, anchor, { placement, gap: 8 })
  const id = useId()
  // sem texto não abre, assim dá para passar o texto só quando ele existe
  const show = open && label != null && label !== false && label !== ''
  return (
    <>
      <span
        ref={anchor}
        className="bz-anchor"
        aria-describedby={show ? id : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {children}
      </span>
      {show &&
        createPortal(
          <div ref={ref} id={id} role="tooltip" className="bz-tip" style={{ position: 'fixed', left: 0, top: 0, visibility: 'hidden' }}>
            {label}
          </div>,
          document.body,
        )}
    </>
  )
}

/* ---------- Avisos rápidos (toast) ---------- */
export type ToastTone = 'success' | 'error' | 'warning' | 'info'
type ToastInput = { title: string; text?: string; tone?: ToastTone; action?: { label: string; onClick: () => void }; duration?: number }
type ToastItem = ToastInput & { id: number }

const ToastContext = createContext<((t: ToastInput) => void) | null>(null)

export const TONE_ICON: Record<ToastTone, ReactNode> = {
  success: <CheckCircle2 size={18} />,
  error: <XCircle size={18} />,
  warning: <AlertTriangle size={18} />,
  info: <Info size={18} />,
}

/** Envolva o app com este componente para usar `useToast`. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { t: tx } = useText()
  const [list, setList] = useState<ToastItem[]>([])
  const seq = useRef(0)

  const remove = useCallback((id: number) => setList((l) => l.filter((t) => t.id !== id)), [])
  const push = useCallback(
    (t: ToastInput) => {
      const id = ++seq.current
      setList((l) => [...l.slice(-3), { ...t, id }])
      window.setTimeout(() => remove(id), t.duration ?? 4500)
    },
    [remove],
  )

  // No servidor não existe document, então a caixa dos avisos só entra depois de montar no navegador.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      {mounted &&
        createPortal(
        <div className="bz-toasts" role="region" aria-label={tx.notices} aria-live="polite">
          {list.map((t) => (
            <div key={t.id} className={cx('bz-toast', `bz-toast--${t.tone ?? 'success'}`)}>
              <span className="bz-toast__icon">{TONE_ICON[t.tone ?? 'success']}</span>
              <div className="bz-toast__text">
                <b>{t.title}</b>
                {t.text && <span>{t.text}</span>}
              </div>
              {t.action && (
                <button
                  type="button"
                  className="bz-toast__action"
                  onClick={() => {
                    t.action?.onClick()
                    remove(t.id)
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <button type="button" className="bz-toast__x" aria-label={tx.closeNotice} onClick={() => remove(t.id)}>
                <X size={14} />
              </button>
            </div>
          ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const push = useContext(ToastContext)
  if (!push) throw new Error('useToast precisa do ToastProvider em volta do app')
  return push
}

/* ---------- Confirmação ---------- */
export type ConfirmInput = { title: string; text?: ReactNode; confirmLabel?: string; cancelLabel?: string; danger?: boolean }

const ConfirmContext = createContext<((c: ConfirmInput) => Promise<boolean>) | null>(null)

/** Envolva o app com este componente para usar `useConfirm`. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useText()
  const [ask, setAsk] = useState<ConfirmInput | null>(null)
  const done = useRef<((ok: boolean) => void) | null>(null)

  const confirm = useCallback(
    (c: ConfirmInput) =>
      new Promise<boolean>((resolve) => {
        done.current?.(false)
        done.current = resolve
        setAsk(c)
      }),
    [],
  )
  const answer = (ok: boolean) => {
    done.current?.(ok)
    done.current = null
    setAsk(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={!!ask}
        onClose={() => answer(false)}
        title={ask?.title}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => answer(false)}>
              {ask?.cancelLabel ?? t.cancel}
            </Button>
            <Button variant={ask?.danger ? 'danger' : 'primary'} onClick={() => answer(true)}>
              {ask?.confirmLabel ?? t.confirm}
            </Button>
          </>
        }
      >
        {ask?.text && <p className="bz-confirm__text">{ask.text}</p>}
      </Modal>
    </ConfirmContext.Provider>
  )
}

/** Abre uma pergunta de sim ou não e devolve a resposta: `if (await confirm({ title })) ...` */
export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm precisa de um <ConfirmProvider> em volta do app')
  return ctx
}

/* ---------- Atalho de teclado ---------- */
/** Liga um atalho como 'mod+k'. `mod` é Ctrl no Windows e Cmd no Mac. */
export function useHotkey(combo: string, handler: () => void) {
  const fn = useRef(handler)
  fn.current = handler
  useEffect(() => {
    const parts = combo.toLowerCase().split('+')
    const key = parts[parts.length - 1]
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== key) return
      if (parts.includes('mod') !== (e.metaKey || e.ctrlKey)) return
      if (parts.includes('shift') !== e.shiftKey) return
      e.preventDefault()
      fn.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [combo])
}

/* ---------- Paleta de comandos ---------- */
export type Command = { id: string; label: string; group?: string; icon?: ReactNode; hint?: string; keywords?: string; onSelect: () => void }

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function CommandPalette({ open, onClose, commands, placeholder }: { open: boolean; onClose: () => void; commands: Command[]; placeholder?: string }) {
  const { t } = useText()
  const ref = useOverlay(open, onClose)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActive(0)
    input.current?.focus()
  }, [open])
  useEffect(() => {
    list.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  if (!open || typeof document === 'undefined') return null
  const words = plain(query).split(/\s+/).filter(Boolean)
  const found = commands.filter((c) => {
    const hay = plain(`${c.label} ${c.group ?? ''} ${c.keywords ?? ''}`)
    return words.every((w) => hay.includes(w))
  })
  const run = (c: Command) => {
    onClose()
    c.onSelect()
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (found.length) setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length)
    } else if (e.key === 'Enter' && found[active]) {
      e.preventDefault()
      run(found[active])
    }
  }

  return createPortal(
    <div className="bz-overlay bz-overlay--top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="bz-modal bz-cmd" role="dialog" aria-modal="true" aria-label={placeholder ?? t.commandPlaceholder} tabIndex={-1} onKeyDown={onKey}>
        <div className="bz-cmd__search">
          <Search size={18} />
          <input
            ref={input}
            value={query}
            placeholder={placeholder ?? t.commandPlaceholder}
            role="combobox"
            aria-expanded
            aria-autocomplete="list"
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
          />
          <kbd className="bz-kbd">Esc</kbd>
        </div>
        <div ref={list} className="bz-cmd__list" role="listbox">
          {found.map((c, i) => (
            <div key={c.id}>
              {c.group && c.group !== found[i - 1]?.group && <p className="bz-cmd__group">{c.group}</p>}
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                tabIndex={-1}
                className={cx('bz-menu__item', i === active && 'is-active')}
                onMouseMove={() => setActive(i)}
                onClick={() => run(c)}
              >
                {c.icon && <span className="bz-menu__icon">{c.icon}</span>}
                <span className="bz-menu__text">{c.label}</span>
                {c.hint && <kbd className="bz-kbd">{c.hint}</kbd>}
              </button>
            </div>
          ))}
          {!found.length && <p className="bz-combo__empty">{t.noResults}</p>}
        </div>
        <div className="bz-cmd__foot">
          <span>
            <kbd className="bz-kbd">↑</kbd>
            <kbd className="bz-kbd">↓</kbd> {t.commandMove}
          </span>
          <span>
            <kbd className="bz-kbd">Enter</kbd> {t.commandOpen}
          </span>
          <span>
            <kbd className="bz-kbd">Esc</kbd> {t.commandClose}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
