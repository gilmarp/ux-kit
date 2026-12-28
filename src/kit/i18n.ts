import { useSyncExternalStore } from 'react'

/* ---------- Kit texts ---------- */
/* Every text that the kit writes by itself lives here. Labels that the app passes as props are not here. */
const EN = {
  close: 'Close',
  closeNotice: 'Dismiss',
  notices: 'Notifications',
  loading: 'Loading',
  optional: 'optional',
  choose: 'Choose',
  chooseDate: 'Pick a date',
  chooseRange: 'Pick a date range',
  chooseTime: 'Pick a time',
  search: 'Search',
  noResults: 'Nothing found',
  clear: 'Clear',
  remove: 'Remove',
  decrease: 'Decrease',
  increase: 'Increase',
  dropTitle: 'Drop a file here or click to choose',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  from: 'From',
  to: 'To',
  hour: 'Hour',
  minute: 'Minute',
  today: 'Today',
  last7: 'Last 7 days',
  last30: 'Last 30 days',
  thisMonth: 'This month',
  expandRow: 'Show details',
  collapseRow: 'Hide details',
  total: 'Total',
  required: 'Fill in this field',
  invalidEmail: 'Invalid e-mail',
  selectAll: 'Select all',
  selectRow: 'Select row',
  path: 'Breadcrumb',
  pages: 'Pages',
  prevPage: 'Previous page',
  nextPage: 'Next page',
  swap: 'Swap origin and destination',
  full: 'Full',
  expected: 'Expected',
  cancel: 'Cancel',
  confirm: 'Confirm',
  commandPlaceholder: 'Search pages and actions',
  commandMove: 'move',
  commandOpen: 'open',
  commandClose: 'close',
  menu: 'Menu',
  helpScreen: 'How to read this screen',
  pageSummary: 'Page summary',
  more: 'More',
  collapseMenu: 'Collapse menu',
  expandMenu: 'Expand menu',
  themeLabel: 'Color theme',
  themeBrisa: 'Sage green',
  themeOceano: 'Blue',
  themeArdosia: 'Slate blue',
  themePetroleo: 'Petrol blue',
  themeVinho: 'Burgundy',
  themeGrafite: 'Gray',
  modeLight: 'Light',
  modeDark: 'Dark',
  modeAuto: 'System',
  timeZoneMap: 'Time zone map',
  timeZoneKeys: 'Use the left and right arrow keys to change the band and Enter to pick it',
  timeZoneCredit: 'Time zone boundaries © OpenStreetMap contributors, ODbL',
  timeZoneComputer: 'This computer',
  timeZoneSearch: 'Search a city, a time zone or a place',
  timeZoneSearchHint: 'Lisbon, Tokyo, America/Sao_Paulo...',
  timeZoneNone: 'No time zone with this name',
  globe: 'Globe with the network routes. Drag to rotate.',
  sceneFailed: 'The drawing did not start',
  sceneFailedText: 'This browser could not show it.',
  minLength: (n: number) => `Use at least ${n} characters`,
  stars: (value: number) => `${value} out of 5`,
  seats: (boarded: number, checked: number, free: number) => `${boarded} boarded, ${checked} checked in, ${free} free`,
  code: (value: string) => `Code ${value}`,
}

export type KitText = typeof EN

const PT: KitText = {
  close: 'Fechar',
  closeNotice: 'Fechar aviso',
  notices: 'Avisos',
  loading: 'Carregando',
  optional: 'opcional',
  choose: 'Escolha',
  chooseDate: 'Escolha uma data',
  chooseRange: 'Escolha o período',
  chooseTime: 'Escolha a hora',
  search: 'Buscar',
  noResults: 'Nada encontrado',
  clear: 'Limpar',
  remove: 'Remover',
  decrease: 'Diminuir',
  increase: 'Aumentar',
  dropTitle: 'Arraste um arquivo ou clique para escolher',
  prevMonth: 'Mês anterior',
  nextMonth: 'Próximo mês',
  from: 'De',
  to: 'Até',
  hour: 'Hora',
  minute: 'Minuto',
  today: 'Hoje',
  last7: 'Últimos 7 dias',
  last30: 'Últimos 30 dias',
  thisMonth: 'Este mês',
  expandRow: 'Abrir detalhes',
  collapseRow: 'Fechar detalhes',
  total: 'Total',
  required: 'Preencha este campo',
  invalidEmail: 'E-mail inválido',
  selectAll: 'Selecionar todas',
  selectRow: 'Selecionar linha',
  path: 'Caminho',
  pages: 'Páginas',
  prevPage: 'Página anterior',
  nextPage: 'Próxima página',
  swap: 'Inverter origem e destino',
  full: 'Cheio',
  expected: 'Esperado',
  cancel: 'Cancelar',
  confirm: 'Confirmar',
  commandPlaceholder: 'Buscar telas e ações',
  commandMove: 'navegar',
  commandOpen: 'abrir',
  commandClose: 'fechar',
  menu: 'Menu',
  helpScreen: 'Como ler esta tela',
  pageSummary: 'Resumo da página',
  more: 'Mais',
  collapseMenu: 'Recolher menu',
  expandMenu: 'Abrir menu',
  themeLabel: 'Tema de cores',
  themeBrisa: 'Verde sálvia',
  themeOceano: 'Azul',
  themeArdosia: 'Azul acinzentado',
  themePetroleo: 'Azul-petróleo',
  themeVinho: 'Bordô',
  themeGrafite: 'Cinza',
  modeLight: 'Claro',
  modeDark: 'Escuro',
  modeAuto: 'Automático',
  timeZoneMap: 'Mapa de fusos horários',
  timeZoneKeys: 'Use as setas para os lados para mudar de faixa e Enter para escolher',
  timeZoneCredit: 'Limites dos fusos © colaboradores do OpenStreetMap, ODbL',
  timeZoneComputer: 'Este computador',
  timeZoneSearch: 'Buscar cidade, fuso ou lugar',
  timeZoneSearchHint: 'Lisboa, Tóquio, America/Sao_Paulo...',
  timeZoneNone: 'Nenhum fuso com esse nome',
  globe: 'Globo com as rotas da malha. Arraste para girar.',
  sceneFailed: 'O desenho não abriu',
  sceneFailedText: 'Este navegador não conseguiu mostrar.',
  minLength: (n) => `Use pelo menos ${n} letras`,
  stars: (value) => `${value} de 5`,
  seats: (boarded, checked, free) => `${boarded} embarcados, ${checked} com check-in, ${free} livres`,
  code: (value) => `Código ${value}`,
}

/** Languages that come ready. */
export const KIT_LOCALES: Record<string, KitText> = { en: EN, 'pt-BR': PT }

type State = { locale: string; t: KitText }

let state: State = { locale: 'en', t: EN }
const listeners = new Set<() => void>()

/**
 * Changes the language of the kit texts and the format of dates and numbers.
 * `locale` is a code like 'en', 'pt-BR' or 'es-AR'. For a language that does not come ready,
 * pass the texts in `text`; what is missing stays in the closest language or in English.
 */
export function setLocale(locale: string, text?: Partial<KitText>) {
  const lang = locale.split('-')[0]
  const near = Object.keys(KIT_LOCALES).find((k) => k.split('-')[0] === lang)
  const base = KIT_LOCALES[locale] ?? (near ? KIT_LOCALES[near] : EN)
  state = { locale, t: { ...base, ...text } }
  listeners.forEach((fn) => fn())
}

/** Current texts, to use outside components. It does not tell you when the language changes. */
export function getText() {
  return state.t
}

export function getLocale() {
  return state.locale
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
const snapshot = () => state

/** Current texts and language. The component renders again when the language changes. */
export function useText(): State {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
