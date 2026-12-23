import { useSyncExternalStore } from 'react'

/* ---------- Textos do kit ---------- */
/* Todo texto que o kit escreve sozinho mora aqui. Rótulos que o app passa por prop não entram. */
const PT = {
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
  minLength: (n: number) => `Use pelo menos ${n} letras`,
  stars: (value: number) => `${value} de 5`,
  seats: (boarded: number, checked: number, free: number) => `${boarded} embarcados, ${checked} com check-in, ${free} livres`,
  code: (value: string) => `Código ${value}`,
}

export type KitText = typeof PT

const EN: KitText = {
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
  minLength: (n) => `Use at least ${n} characters`,
  stars: (value) => `${value} out of 5`,
  seats: (boarded, checked, free) => `${boarded} boarded, ${checked} checked in, ${free} free`,
  code: (value) => `Code ${value}`,
}

/** Idiomas que já vêm prontos. */
export const KIT_LOCALES: Record<string, KitText> = { 'pt-BR': PT, en: EN }

type State = { locale: string; t: KitText }

let state: State = { locale: 'pt-BR', t: PT }
const listeners = new Set<() => void>()

/**
 * Troca o idioma dos textos do kit e o formato de datas e números.
 * `locale` é um código como 'pt-BR', 'en' ou 'es-AR'. Para um idioma que não vem pronto,
 * passe os textos em `text`; o que faltar fica no idioma mais próximo ou em português.
 */
export function setLocale(locale: string, text?: Partial<KitText>) {
  const base = KIT_LOCALES[locale] ?? KIT_LOCALES[locale.split('-')[0]] ?? PT
  state = { locale, t: { ...base, ...text } }
  listeners.forEach((fn) => fn())
}

/** Textos atuais, para usar fora de componentes. Não avisa quando o idioma muda. */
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

/** Textos e idioma atuais. O componente é redesenhado quando o idioma muda. */
export function useText(): State {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
