import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './components'

// On the server useLayoutEffect only gives a warning, so we use useEffect there.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export type Placement = 'bottom-start' | 'bottom-end' | 'bottom' | 'top' | 'right'

/**
 * Places a floating element next to an anchor.
 * It uses position: fixed and flips to the other side when it does not fit on the screen.
 */
export function useFloating(
  open: boolean,
  anchor: RefObject<HTMLElement>,
  { placement = 'bottom-start', gap = 8, match = false }: { placement?: Placement; gap?: number; match?: boolean } = {},
) {
  const ref = useRef<HTMLDivElement>(null)

  useIsoLayoutEffect(() => {
    if (!open) return
    const update = () => {
      const a = anchor.current?.getBoundingClientRect()
      const f = ref.current
      if (!a || !f) return
      if (match) f.style.minWidth = `${a.width}px`
      const fw = f.offsetWidth
      const fh = f.offsetHeight
      const vw = window.innerWidth
      const vh = window.innerHeight
      let left = a.left
      let top = a.bottom + gap
      if (placement === 'bottom-end') left = a.right - fw
      if (placement === 'bottom' || placement === 'top') left = a.left + a.width / 2 - fw / 2
      if (placement === 'top') top = a.top - fh - gap
      if (placement === 'right') {
        left = a.right + gap
        top = a.top + a.height / 2 - fh / 2
      } else if (placement === 'top') {
        if (top < 8 && a.bottom + gap + fh < vh) top = a.bottom + gap
      } else if (top + fh > vh - 8 && a.top - fh - gap > 8) {
        top = a.top - fh - gap
      }
      left = Math.max(8, Math.min(left, vw - fw - 8))
      top = Math.max(8, Math.min(top, vh - fh - 8))
      f.style.left = `${Math.round(left)}px`
      f.style.top = `${Math.round(top)}px`
      f.style.visibility = 'visible'
    }
    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [open, anchor, placement, gap, match])

  return ref
}

/**
 * Keeps a small box inside the window, with 8px of room. Put the `ref` on the box.
 * It measures on every render, because the box follows the mouse and changes size, and moves it with `translate`.
 * It also works for the tooltip of a chart library; in that case turn off the tooltip animation.
 */
export function useKeepOnScreen<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null)
  useIsoLayoutEffect(() => {
    const fit = () => {
      const el = ref.current
      if (!el) return
      const margin = 8
      el.style.translate = ''
      const box = el.getBoundingClientRect()
      let dx = 0
      let dy = 0
      if (box.right > window.innerWidth - margin) dx = window.innerWidth - margin - box.right
      if (box.left + dx < margin) dx = margin - box.left
      if (box.bottom > window.innerHeight - margin) dy = window.innerHeight - margin - box.bottom
      if (box.top + dy < margin) dy = margin - box.top
      el.style.translate = dx || dy ? `${Math.round(dx)}px ${Math.round(dy)}px` : ''
    }
    fit()
    // once more on the next frame, for whoever places the box after the render
    const frame = requestAnimationFrame(fit)
    return () => cancelAnimationFrame(frame)
  })
  return ref
}

/**
 * Closes on a click outside or on Esc.
 * `inside` keeps the last click that came from inside through the React tree. It is for a popup
 * that opens inside another one: it lives in another portal, so `contains` does not find it.
 */
export function useDismiss(open: boolean, onClose: () => void, refs: RefObject<HTMLElement>[], inside?: RefObject<Event | null>) {
  const close = useRef(onClose)
  close.current = onClose
  const list = useRef(refs)
  list.current = refs

  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => {
      if (inside?.current === e) return
      const t = e.target as Node
      if (list.current.some((r) => r.current?.contains(t))) return
      close.current()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close.current()
      }
    }
    document.addEventListener('mousedown', down)
    document.addEventListener('keydown', key, true)
    return () => {
      document.removeEventListener('mousedown', down)
      document.removeEventListener('keydown', key, true)
    }
  }, [open])
}

const HIDDEN: CSSProperties = { position: 'fixed', left: 0, top: 0, visibility: 'hidden' }

/** Ready floating box: portal, position and close on a click outside. */
export function Floating({
  open,
  anchor,
  onClose,
  placement,
  match,
  gap,
  className,
  role,
  children,
}: {
  open: boolean
  anchor: RefObject<HTMLElement>
  onClose: () => void
  placement?: Placement
  match?: boolean
  gap?: number
  className?: string
  role?: string
  children: ReactNode
}) {
  const ref = useFloating(open, anchor, { placement, match, gap })
  const inside = useRef<Event | null>(null)
  useDismiss(open, onClose, [anchor, ref], inside)
  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div ref={ref} className={cx('bz-pop', className)} role={role} style={HIDDEN} onMouseDown={(e) => (inside.current = e.nativeEvent)}>
      {children}
    </div>,
    document.body,
  )
}
