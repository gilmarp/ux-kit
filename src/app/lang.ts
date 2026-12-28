import { setLocale } from '../kit'

export type Lang = 'en' | 'pt'
const KEY = 'rota-lang'

function savedLang(): Lang {
  try {
    return localStorage.getItem(KEY) === 'pt' ? 'pt' : 'en'
  } catch {
    return 'en'
  }
}

/** Language of the example app. It is read once, when the page opens. */
export const LANG = savedLang()
export const LOCALE = LANG === 'pt' ? 'pt-BR' : 'en'

setLocale(LOCALE)
document.documentElement.lang = LOCALE
document.title = tr('Rota, example app of the Brisa UX Kit', 'Rota, app de exemplo do Brisa UX Kit')

/** The text in the language of the page. */
export function tr(en: string, pt: string) {
  return LANG === 'pt' ? pt : en
}

/** A number written the English way, like '1,290' or '93.6%'. In Portuguese the comma and the dot swap. */
export function fig(text: string) {
  return LANG === 'pt' ? text.replace(/[.,]/g, (c) => (c === '.' ? ',' : '.')) : text
}

/** Saves the language and loads the page again, so the example data changes too. */
export function changeLang(lang: Lang) {
  if (lang === LANG) return
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    /* without storage the language cannot change */
  }
  window.location.reload()
}
