/*
 * The email that Rota sends, as made up data for the two live scenes. Eight apps send email through one provider, with a
 * limit per second and a quota per day. A governor gives each app its rate, and keeps a part for urgent email.
 */
import { LOCALE, tr } from '../lang'

export const whole = (v: number) => Math.round(v).toLocaleString(LOCALE)
export const perSecond = (v: number) => `${(Number.isInteger(v) ? v : Math.round(v * 10) / 10).toLocaleString(LOCALE)}/s`

/** An app that sends email. One that sent email in the last hours and does not ask for a rate now is off. */
export interface MailApp {
  groupId: string
  appId: string
  instance: string
  application: string
  batchPending: number
  urgentPending: number
  inBatchSplit: boolean
  batchRatePerSecond: number
  urgentRatePerSecond: number
  /** Which governor it asks, a place in governors. Null when it is not asking now. */
  governor: number | null
  off?: boolean
  lastHoursAgo?: number
}

/** What the provider refused of an app: this hour and in the last 24 hours. */
export interface MailRefusals {
  groupId: string
  appId: string
  /** Refused over the rate and tried again. */
  triedNow: number
  /** Not sent: refused over the rate in every try. */
  lostNow: number
  lost24: number
  /** Not sent: over the daily quota. */
  overNow: number
  over24: number
  /** Not sent: refused for another reason, like a bad address. */
  otherNow: number
  other24: number
}

export interface MailState {
  limits: { ratePerSecond: number; urgentReservePerSecond: number; dailyLimit: number; minBatchRatePerSecond: number; leaseMs: number; split: 'usage' | 'equal' }
  usedLastDay: number
  holdAt: number
  dailyHold: boolean
  batchPoolPerSecond: number
  batchBackends: number
  backends: MailApp[]
  governors: string[]
  known: { groupId: string; appId: string; application: string; lastHoursAgo: number }[]
  refusals: MailRefusals[]
}

export interface MailHour {
  batch: number
  other: number
  throttled: number
  throttleFailures: number
  dailyQuotaFailures: number
  otherFailures: number
}

export type MailPick = { kind: 'application'; groupId: string; appId: string } | { kind: 'provider' } | { kind: 'governor'; instance: string | null }

export interface MailDetail {
  title: string
  subtitle: string
  chartTitle: string
  hours: MailHour[]
  stats: [string, string][]
  shares?: { groupId: string; appId: string; application: string; value: number }[]
}

const sum = (hours: MailHour[], of: (h: MailHour) => number) => hours.reduce((t, h) => t + of(h), 0)
const triedOf = (h: MailHour) => Math.max(0, h.throttled - h.throttleFailures)
const lostOf = (h: MailHour) => h.throttleFailures + h.dailyQuotaFailures
const sentOf = (h: MailHour) => h.batch + h.other

export function hourReading(hour: MailHour, back: number) {
  const when = back === 0 ? tr('This hour', 'Nesta hora') : tr(`${back} ${back === 1 ? 'hour' : 'hours'} ago`, `Há ${back} ${back === 1 ? 'hora' : 'horas'}`)
  return { when, tried: triedOf(hour), lost: lostOf(hour), failed: hour.otherFailures }
}

/** The email of the day is near the line where batch stops. */
export const nearDailyLimit = (s: Pick<MailState, 'usedLastDay' | 'holdAt'>) => s.usedLastDay >= s.holdAt * 0.9

/* ---------- Made up data ---------- */
export type ScenarioId = 'fine' | 'busy' | 'held'
export const SCENARIOS: { id: ScenarioId; label: string }[] = [
  { id: 'fine', label: tr('All fine', 'Tudo bem') },
  { id: 'busy', label: tr('Busy', 'Cheio') },
  { id: 'held', label: tr('Batch held', 'Lote parado') },
]
const CASES: Record<ScenarioId, { asking: number; used: number; trouble: number }> = {
  fine: { asking: 5, used: 0.38, trouble: 0 },
  busy: { asking: 7, used: 0.62, trouble: 1 },
  held: { asking: 5, used: 0.96, trouble: 0 },
}

const APPS = [
  tr('Bookings', 'Reservas'),
  tr('Boarding passes', 'Cartões de embarque'),
  tr('Offers', 'Ofertas'),
  tr('Check-in', 'Check-in'),
  tr('Hotels', 'Hotéis'),
  tr('Receipts', 'Recibos'),
  tr('Loyalty', 'Fidelidade'),
  tr('Surveys', 'Pesquisas'),
]
const WEIGHTS = [8, 3.4, 5, 1.4, 1.8, 1.1, 2.2, 1]
const LIMITS: MailState['limits'] = { ratePerSecond: 30, urgentReservePerSecond: 5, dailyLimit: 75000, minBatchRatePerSecond: 2, leaseMs: 15000, split: 'usage' }
const POOL = LIMITS.ratePerSecond - LIMITS.urgentReservePerSecond
const HOLD_AT = LIMITS.dailyLimit * 0.95

// a random that repeats, so each scenario opens with the same picture
const wave = (a: number, b: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}

function hoursOf(i: number, id: ScenarioId): MailHour[] {
  const { asking, trouble, used } = CASES[id]
  const all = WEIGHTS.reduce((t, w) => t + w, 0)
  return Array.from({ length: 24 }, (_, at) => {
    const quiet = i >= asking && at > 14
    const batch = quiet ? 0 : Math.round(((LIMITS.dailyLimit * used * WEIGHTS[i]) / all / 24) * (0.5 + wave(i, at)))
    const bad = trouble && !quiet && at % 5 === i % 5 ? 1 : 0
    return {
      batch,
      other: quiet ? 0 : Math.round(wave(at, i) * 18),
      throttled: bad * Math.round(20 + 30 * wave(i, at + 7)),
      throttleFailures: bad * Math.round(6 * wave(i, at + 3)),
      dailyQuotaFailures: 0,
      otherFailures: bad * Math.round(5 * wave(i, at + 5)),
    }
  })
}

const groupId = 'rota'
const appId = (i: number) => `app-${i}`

/** The state after some steps of the clock: the queues go up and down and the count of the day grows. */
export function mailState(id: ScenarioId, step: number): MailState {
  const { asking, used, trouble } = CASES[id]
  const held = id === 'held'
  const total = WEIGHTS.slice(0, asking).reduce((t, w) => t + w, 0)
  return {
    limits: LIMITS,
    usedLastDay: Math.round(LIMITS.dailyLimit * used + (held ? 0 : (step % 200) * 60)),
    holdAt: HOLD_AT,
    dailyHold: held,
    batchPoolPerSecond: POOL,
    batchBackends: asking,
    backends: Array.from({ length: asking }, (_, i) => ({
      groupId,
      appId: appId(i),
      instance: `i-${i}`,
      application: APPS[i],
      batchPending: Math.round(500 + 7000 * wave(i, 1) + (held ? Math.min(step, 60) * 40 : 900 * Math.sin(step / 3 + i))),
      urgentPending: (i + step) % 3 === 0 ? 1 + Math.round(8 * wave(i, step)) : 0,
      inBatchSplit: true,
      batchRatePerSecond: held ? 0 : Math.max(1, Math.round((POOL * WEIGHTS[i] * 10) / total) / 10),
      urgentRatePerSecond: LIMITS.urgentReservePerSecond,
      governor: 0,
    })),
    governors: ['gov-1'],
    known: APPS.map((application, i) => ({ groupId, appId: appId(i), application, lastHoursAgo: i < asking ? 0 : 9 })),
    refusals: APPS.map((_, i) => {
      const hours = hoursOf(i, id)
      const now = trouble && i < 2 ? 1 : 0
      return {
        groupId,
        appId: appId(i),
        triedNow: now * 18,
        lostNow: now * 2,
        lost24: sum(hours, (h) => h.throttleFailures),
        overNow: 0,
        over24: 0,
        otherNow: now,
        other24: sum(hours, (h) => h.otherFailures),
      }
    }),
  }
}

/** What a click opens: the last 24 hours of an app, or of the provider. */
export function mailDetail(pick: MailPick, id: ScenarioId, state: MailState): MailDetail | null {
  const chartTitle = tr('Last 24 hours', 'Últimas 24 horas')
  const all = APPS.map((_, i) => hoursOf(i, id))
  const allSent = all.reduce((t, h) => t + sum(h, sentOf), 0)
  const tail = (hours: MailHour[]): [string, string][] => [
    [tr('Tried again', 'Tentados de novo'), whole(sum(hours, triedOf))],
    [tr('Not sent', 'Não enviados'), whole(sum(hours, lostOf))],
  ]
  if (pick.kind === 'application') {
    const i = APPS.findIndex((_, at) => appId(at) === pick.appId)
    if (i < 0) return null
    const sent = sum(all[i], sentOf)
    return {
      title: APPS[i],
      subtitle: tr('Email to the passengers', 'E-mail para os passageiros'),
      chartTitle,
      hours: all[i],
      stats: [
        [tr('Sent', 'Enviados'), whole(sent)],
        [tr('Batch', 'Em lote'), whole(sum(all[i], (h) => h.batch))],
        ...tail(all[i]),
        [tr('Part of all', 'Parte do total'), `${Math.round((sent / allSent) * 100)}%`],
      ],
    }
  }
  if (pick.kind !== 'provider') return null
  const hours = all[0].map((_, at) => all.reduce((t, h) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v + h[at][k as keyof MailHour]])) as unknown as MailHour, { batch: 0, other: 0, throttled: 0, throttleFailures: 0, dailyQuotaFailures: 0, otherFailures: 0 }))
  return {
    title: tr('Mail provider', 'Provedor de e-mail'),
    subtitle: tr('The email of 24 hours, by app', 'O e-mail de 24 horas, por app'),
    chartTitle,
    hours,
    stats: [
      [tr('Emails per second', 'E-mails por segundo'), whole(LIMITS.ratePerSecond)],
      [chartTitle, `${whole(state.usedLastDay)} ${tr('of', 'de')} ${whole(LIMITS.dailyLimit)}`],
      [tr('Batch held at', 'Lote para em'), whole(HOLD_AT)],
      ...tail(hours),
    ],
    shares: APPS.map((application, i) => ({ groupId, appId: appId(i), application, value: sum(all[i], sentOf) })),
  }
}

/** What the drawing says, for the screen reader. */
export const mailLabel = (s: MailState) =>
  tr(
    `${s.backends.length} apps sending email now. ${s.dailyHold ? 'Batch email is held.' : `Batch email gets ${perSecond(s.batchPoolPerSecond)}.`} ${whole(s.usedLastDay)} of ${whole(s.limits.dailyLimit)} emails in the last 24 hours.`,
    `${s.backends.length} apps enviando e-mail agora. ${s.dailyHold ? 'O e-mail em lote está parado.' : `O e-mail em lote tem ${perSecond(s.batchPoolPerSecond)}.`} ${whole(s.usedLastDay)} de ${whole(s.limits.dailyLimit)} e-mails nas últimas 24 horas.`,
  )
