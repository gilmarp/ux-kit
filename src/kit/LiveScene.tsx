import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ImageOff } from 'lucide-react'
import { cx } from './components'
import { EmptyState, Skeleton } from './display'
import { useText } from './i18n'

/** What LiveScene gives to every scene when it starts. A scene can ask for more, with the `options` prop. */
export interface SceneBase {
  /** An empty element over the canvas, as big as it: chips, panels, or the SVG of a 2D drawing. Clicks go through it. */
  labels: HTMLElement
  /** The small scene of a card: no words and no details, a click anywhere calls onOpen. */
  mini: boolean
  /** The page is in dark mode when the scene starts. After that the scene gets `night`. */
  night: boolean
  /** The user asked for less motion in the system. */
  still: boolean
  /** Always true: the scene has no sky and no card under it, the page shows around it. */
  clear: boolean
  onOpen: () => void
  /** The scene calls it when it opens (true) or closes (false) a detail. */
  onFocus: (open: boolean) => void
}

/** What a scene gives back. */
export interface SceneHandle<State> {
  /** A new reading of the data. The scene goes to it with a soft motion, it does not start again. */
  update(state: State): void
  /** Dark mode on or off, at once. */
  night?(on: boolean): void
  /** Frees everything: the animation, the listeners, the WebGL context. */
  stop(): void
}

/** A scene is a function that draws on a canvas. It has no React inside, so the same file works in any app. */
export type SceneMount<State, Options = object> = (canvas: HTMLCanvasElement, options: SceneBase & Options) => SceneHandle<State>

type Props<State, Options extends object> = {
  /** Loads the scene, only in the browser and only when its place comes near the screen: `() => import('./scene').then((m) => m.mountScene)`. */
  load: () => Promise<SceneMount<State, Options>>
  /** The data that the scene draws. A new object is a new reading. */
  state: State
  /** What the state says, in one sentence, for the screen reader. Write it again on each reading. */
  label: string
  /**
   * What else this scene asks for: the function that loads its meshes, the one that builds a detail.
   * The functions can change on each render, the scene always calls the last one. The other values are read only once.
   */
  options?: Options
  /** Height in px. With none, it takes the height of the parent element. */
  height?: number
  /** The small scene for a card. Fixed for each place: change the `key` to change it. */
  mini?: boolean
  /** Click on the small scene. */
  onOpen?: () => void
  /** Shows over the top left corner of the drawing, and goes away while a detail is open. */
  notes?: ReactNode
  /** What shows when the scene does not start, for example without WebGL. With `mini` nothing shows. */
  fallback?: ReactNode
  className?: string
}

const isDark = () => document.documentElement.dataset.bzMode === 'dark'

/**
 * Puts a live drawing on the page: a 3D scene (three.js) or a 2D one, that moves with the data of the app. The scene is
 * yours, LiveScene takes care of the rest: loads it only when its place comes near the screen, gives it each new state, follows the dark mode, and
 * stops it on unmount. While it loads there is a skeleton, and when it does not start there is a message.
 */
export function LiveScene<State, Options extends object = object>({ load, state, label, options, height, mini = false, onOpen, notes, fallback, className }: Props<State, Options>) {
  const { t } = useText()
  const host = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const scene = useRef<SceneHandle<State> | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [focused, setFocused] = useState(false)
  // the scene starts when its place comes near the screen
  const [near, setNear] = useState(false)
  const live = useRef({ state, label, options, onOpen })
  live.current = { state, label, options, onOpen }

  useEffect(() => {
    if (!host.current || typeof IntersectionObserver === 'undefined') return setNear(true)
    const watch = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && setNear(true), { rootMargin: '200px' })
    watch.observe(host.current)
    return () => watch.disconnect()
  }, [])

  useEffect(() => {
    const el = host.current
    if (!el || !near) return
    let gone = false
    // a new canvas each time: a canvas keeps its WebGL context, and the context of a stopped scene is lost
    const canvas = document.createElement('canvas')
    const labels = document.createElement('div')
    canvas.className = 'bz-scene__canvas'
    labels.className = 'bz-scene__labels'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', live.current.label)
    el.append(canvas, labels)
    canvasRef.current = canvas
    setStatus('loading')

    const fail = (error: unknown) => {
      if (gone) return
      console.error('[LiveScene] the scene did not start:', error)
      setStatus('failed')
    }
    // the functions of the options always call the last one that the app passed
    const extra = Object.fromEntries(
      Object.entries(live.current.options ?? {}).map(([key, value]) => [
        key,
        typeof value === 'function' ? (...args: unknown[]) => (live.current.options as Record<string, (...a: unknown[]) => unknown>)?.[key]?.(...args) : value,
      ]),
    ) as Options

    Promise.resolve()
      .then(load)
      .then((mount) => {
        if (gone) return
        const handle = mount(canvas, {
          ...extra,
          labels,
          mini,
          night: isDark(),
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          clear: true,
          onOpen: () => live.current.onOpen?.(),
          onFocus: (open: boolean) => !gone && setFocused(open),
        })
        scene.current = handle
        handle.update(live.current.state)
        setStatus('ready')
      })
      .catch(fail)

    const mode = new MutationObserver(() => scene.current?.night?.(isDark()))
    mode.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bz-mode'] })
    return () => {
      gone = true
      mode.disconnect()
      scene.current?.stop()
      scene.current = null
      canvasRef.current = null
      canvas.remove()
      labels.remove()
    }
    // the scene starts once for each place, the rest of the props is read from live
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mini, near])

  useEffect(() => {
    scene.current?.update(state)
  }, [state])

  useEffect(() => {
    canvasRef.current?.setAttribute('aria-label', label)
  }, [label])

  const failed = status === 'failed'
  // a scene far from the screen is not loading yet, and the page around it must not count as loading (ScrollHint waits for that)
  const waiting = near && status === 'loading'
  if (failed && mini) return null
  return (
    <div className={cx('bz-scene', mini && 'bz-scene--mini', className)} style={{ height }} aria-busy={waiting || undefined}>
      <div ref={host} className="bz-scene__host" hidden={failed} />
      {waiting && !mini && (
        <div className="bz-scene__wait">
          <Skeleton height="100%" radius={22} />
        </div>
      )}
      {failed && (fallback ?? <EmptyState icon={<ImageOff size={24} />} title={t.sceneFailed} text={t.sceneFailedText} />)}
      {notes && !failed && !focused && <div className="bz-scene__notes">{notes}</div>}
    </div>
  )
}
