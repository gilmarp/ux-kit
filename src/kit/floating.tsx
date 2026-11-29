import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './components'

// No servidor o useLayoutEffect só gera aviso, então lá usamos o useEffect.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export type Placement = 'bottom-start' | 'bottom-end' | 'bottom' | 'top' | 'right'

/**
 * Posiciona um elemento flutuante colado em uma âncora.
 * Usa position: fixed e vira para o outro lado quando não cabe na tela.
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
 * Mantém uma caixinha dentro da janela, com 8px de folga. Ponha o `ref` na caixinha.
 * Mede em todo desenho, porque ela anda com o mouse e muda de tamanho, e empurra com `translate`.
 * Serve também para a dica de uma biblioteca de gráficos; nesse caso desligue a animação da dica.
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
    // de novo no próximo quadro, para quem posiciona a caixinha depois do desenho
    const frame = requestAnimationFrame(fit)
    return () => cancelAnimationFrame(frame)
  })
  return ref
}

/**
 * Fecha ao clicar fora ou apertar Esc.
 * `inside` guarda o último clique que veio de dentro pela árvore do React. Serve para o popup
 * que abre dentro de outro: ele mora em outro portal, então o `contains` não acha.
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

/** Caixa flutuante pronta: portal, posição e fechar ao clicar fora. */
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
