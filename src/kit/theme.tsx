import { useSyncExternalStore } from 'react'
import { Check } from 'lucide-react'
import { Segmented, cx } from './components'
import { useText, type KitText } from './i18n'

/* ---------- Color themes ---------- */
/* The palettes are in tokens.css. Here we only choose which one the page uses. */
export const THEMES = [
  { id: 'brisa', label: 'Brisa', hint: 'themeBrisa' },
  { id: 'oceano', label: 'Oceano', hint: 'themeOceano' },
  { id: 'ardosia', label: 'Ardósia', hint: 'themeArdosia' },
  { id: 'petroleo', label: 'Petróleo', hint: 'themePetroleo' },
  { id: 'vinho', label: 'Vinho', hint: 'themeVinho' },
  { id: 'grafite', label: 'Grafite', hint: 'themeGrafite' },
] as const satisfies readonly { id: string; label: string; hint: keyof KitText }[]

export type ThemeId = (typeof THEMES)[number]['id']

const KEY = 'bz-theme'
const listeners = new Set<() => void>()
const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v)

function saved(): ThemeId {
  try {
    const v = localStorage.getItem(KEY)
    return isTheme(v) ? v : 'oceano'
  } catch {
    return 'oceano'
  }
}

let current: ThemeId = typeof document === 'undefined' ? 'oceano' : saved()
if (typeof document !== 'undefined') document.documentElement.dataset.bzTheme = current

export function getTheme(): ThemeId {
  return current
}

/** Changes the theme of the whole page and saves the choice in the browser. */
export function setTheme(id: ThemeId) {
  current = id
  document.documentElement.dataset.bzTheme = id
  try {
    localStorage.setItem(KEY, id)
  } catch {
    /* without storage, the theme lasts only until a reload */
  }
  listeners.forEach((fn) => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function useTheme(): [ThemeId, (id: ThemeId) => void] {
  return [useSyncExternalStore(subscribe, getTheme, getTheme), setTheme]
}

/* ---------- Light and dark mode ---------- */
export const MODES = [
  { id: 'light', label: 'modeLight' },
  { id: 'dark', label: 'modeDark' },
  { id: 'auto', label: 'modeAuto' },
] as const satisfies readonly { id: string; label: keyof KitText }[]

export type ModeId = (typeof MODES)[number]['id']

const MODE_KEY = 'bz-mode'
const prefersDark = typeof window === 'undefined' ? null : window.matchMedia('(prefers-color-scheme: dark)')

function savedMode(): ModeId {
  try {
    const v = localStorage.getItem(MODE_KEY)
    return MODES.some((m) => m.id === v) ? (v as ModeId) : 'light'
  } catch {
    return 'light'
  }
}

let mode: ModeId = typeof document === 'undefined' ? 'light' : savedMode()

/** In auto, it follows the system preference. */
function applyMode() {
  const dark = mode === 'dark' || (mode === 'auto' && !!prefersDark?.matches)
  document.documentElement.dataset.bzMode = dark ? 'dark' : 'light'
}
if (typeof document !== 'undefined') {
  applyMode()
  prefersDark?.addEventListener('change', applyMode)
}

export function getMode(): ModeId {
  return mode
}

/** Changes between light, dark and auto and saves the choice in the browser. */
export function setMode(id: ModeId) {
  mode = id
  applyMode()
  try {
    localStorage.setItem(MODE_KEY, id)
  } catch {
    /* without storage, the mode lasts only until a reload */
  }
  listeners.forEach((fn) => fn())
}

export function useMode(): [ModeId, (id: ModeId) => void] {
  return [useSyncExternalStore(subscribe, getMode, getMode), setMode]
}

/** Buttons to choose light, dark or auto. */
export function ModeSwitch() {
  const { t } = useText()
  const [value, set] = useMode()
  return <Segmented<ModeId> items={MODES.map((m) => ({ id: m.id, label: t[m.label] }))} value={value} onChange={set} />
}

/** Cards to choose the theme. Each card is already painted with the colors of its own theme. */
export function ThemePicker({ label }: { label?: string }) {
  const { t } = useText()
  const [theme, set] = useTheme()
  return (
    <div className="bz-themes" role="radiogroup" aria-label={label ?? t.themeLabel}>
      {THEMES.map((th) => (
        <button
          key={th.id}
          type="button"
          role="radio"
          aria-checked={th.id === theme}
          data-bz-theme={th.id}
          className={cx('bz-theme', th.id === theme && 'is-on')}
          onClick={() => set(th.id)}
        >
          <span className="bz-theme__art" aria-hidden>
            <i />
            <i />
            <i />
            {th.id === theme && (
              <span className="bz-theme__check">
                <Check size={13} strokeWidth={3} />
              </span>
            )}
          </span>
          <b>{th.label}</b>
          <small>{t[th.hint]}</small>
        </button>
      ))}
    </div>
  )
}
