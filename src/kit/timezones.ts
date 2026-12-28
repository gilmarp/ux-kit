/* Data and math of the TimeZoneMap. The data is in ./tzdata and loads only when the map shows. */
import { useEffect, useState } from 'react'

export type ZoneData = {
  /** latitude of the top edge of row 0; each cell is 1 degree */
  top: number
  rows: number
  cols: number
  names: string[]
  /** index of the name in each cell */
  zone: Uint16Array
  /** 1 when the cell is land */
  land: Uint8Array
  /** 1 on small islands, which have to show even when the dots are further apart */
  island: Uint8Array
  /** land cells of each name */
  landCount: Uint32Array
  coords: ({ lat: number; lon: number } | undefined)[]
  /** standard offset of each name, in minutes, for when the browser does not know the name */
  std: number[]
  /** lower case name, or alias, to the index */
  index: Map<string, number>
  /** aliases of each index, to try in the Intl of an old browser */
  aliasesOf: Map<number, string[]>
}

let loading: Promise<ZoneData> | null = null
let loaded: ZoneData | null = null

/** Loads the data only once. */
export function loadZones(): Promise<ZoneData> {
  if (!loading) {
    loading = import('./tzdata').then((m) => (loaded = decode(m)))
    loading.catch(() => (loading = null))
  }
  return loading
}

/** The data, if it is already loaded. */
export function zonesIfLoaded() {
  return loaded
}

function decode(m: typeof import('./tzdata')): ZoneData {
  const names = m.TZ_NAMES.split(' ')
  const coords = m.TZ_COORDS.split(';').map((s) => {
    if (!s) return undefined
    const [lat, lon] = s.split(',').map(Number)
    return { lat: lat / 10, lon: lon / 10 }
  })
  const index = new Map<string, number>()
  names.forEach((n, i) => index.set(n.toLowerCase(), i))
  const aliasesOf = new Map<number, string[]>()
  for (const pair of m.TZ_ALIASES.split(' ')) {
    const at = pair.lastIndexOf(':')
    const name = pair.slice(0, at)
    const i = Number(pair.slice(at + 1))
    if (!index.has(name.toLowerCase())) index.set(name.toLowerCase(), i)
    const list = aliasesOf.get(i)
    if (list) list.push(name)
    else aliasesOf.set(i, [name])
  }
  const size = m.TZ_ROWS * m.TZ_COLS
  const zone = new Uint16Array(size)
  const land = new Uint8Array(size)
  const landCount = new Uint32Array(names.length)
  let c = 0
  for (let k = 0; k < m.TZ_GRID.length; k += 2) {
    const v = m.TZ_GRID[k]
    const z = v >> 1
    const l = v & 1
    const end = c + m.TZ_GRID[k + 1]
    zone.fill(z, c, end)
    land.fill(l, c, end)
    if (l) landCount[z] += end - c
    c = end
  }
  const island = new Uint8Array(size)
  for (const i of m.TZ_ISLANDS) island[i] = 1
  return {
    top: m.TZ_TOP,
    rows: m.TZ_ROWS,
    cols: m.TZ_COLS,
    names,
    zone,
    land,
    island,
    landCount,
    coords,
    std: m.TZ_STD.map((q) => q * 15),
    index,
    aliasesOf,
  }
}

/** Index of an IANA name or of an alias (like Asia/Calcutta), upper or lower case. */
export function zoneIndex(data: ZoneData, zone: string | undefined) {
  return zone ? data.index.get(zone.toLowerCase()) : undefined
}

/**
 * Coordinates of the city of an IANA time zone, from the IANA zone.tab. Takes aliases.
 * It loads the map data on the first call, so it returns a Promise.
 */
export async function zoneCoords(zone: string): Promise<{ lat: number; lon: number } | undefined> {
  const data = await loadZones()
  const i = zoneIndex(data, zone)
  return i === undefined ? undefined : data.coords[i]
}

/** The time zone of a place, from the map grid. The grid is 1 degree, so very close to a border it can give the time zone next to it. */
export function zoneAtIn(data: ZoneData, lat: number, lon: number): string {
  const row = Math.max(0, Math.min(data.rows - 1, Math.floor(data.top - lat)))
  const col = Math.max(0, Math.min(data.cols - 1, Math.floor((((lon + 180) % 360) + 360) % 360)))
  return data.names[data.zone[row * data.cols + col]]
}

/**
 * IANA time zone of a latitude and longitude. At sea it returns the nautical one, like Etc/GMT+3.
 * It loads the map data on the first call, so it returns a Promise.
 */
export async function zoneAt(lat: number, lon: number): Promise<string> {
  return zoneAtIn(await loadZones(), lat, lon)
}

/* ---------- offsets ---------- */

const formats = new Map<string, Intl.DateTimeFormat | null>()

function format(zone: string) {
  let f = formats.get(zone)
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' })
    } catch {
      f = null
    }
    formats.set(zone, f)
  }
  return f
}

/** Offset of an IANA time zone at the moment `at`, in minutes, as Intl gives it. undefined if the browser does not know the name. */
export function offsetOf(zone: string, at: Date): number | undefined {
  const f = format(zone)
  if (!f) return undefined
  const name = f.formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? ''
  const m = /([+-])(\d{1,2})(?::?(\d{2}))?/.exec(name)
  if (!m) return 0
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0))
}

/** Current offset of each name in the list. Tries the name, then the aliases, then the standard offset from tzdata. */
export function zoneOffsets(data: ZoneData, at: Date) {
  const out = new Int16Array(data.names.length)
  data.names.forEach((name, i) => {
    let v = offsetOf(name, at)
    for (const alias of data.aliasesOf.get(i) ?? []) {
      if (v !== undefined) break
      v = offsetOf(alias, at)
    }
    out[i] = v ?? data.std[i]
  })
  return out
}

/** Offset of any value: from Intl, or the standard offset when the browser does not know it. */
export function offsetOrStd(data: ZoneData | null, zone: string, at: Date, offsets?: Int16Array) {
  const v = offsetOf(zone, at)
  if (v !== undefined || !data) return v
  const i = zoneIndex(data, zone)
  return i === undefined ? undefined : offsets ? offsets[i] : data.std[i]
}

/** "UTC−05:00", with the typographic minus sign. */
export function offsetLabel(minutes: number) {
  const a = Math.abs(minutes)
  const hh = String(Math.floor(a / 60)).padStart(2, '0')
  const mm = String(a % 60).padStart(2, '0')
  return `UTC${minutes < 0 ? '−' : '+'}${hh}:${mm}`
}

/** Short name of the city of a time zone: America/Argentina/Buenos_Aires becomes Buenos Aires. The nautical ones have no city. */
export function zoneCity(zone: string) {
  if (/^etc\//i.test(zone) || !zone.includes('/')) return undefined
  return zone.slice(zone.lastIndexOf('/') + 1).replace(/_/g, ' ')
}

/* ---------- drawn dots ---------- */

export type Dots = {
  /** grid cells per dot */
  step: number
  rows: number
  cols: number
  zone: Uint16Array
  land: Uint8Array
}

const dotCache = new WeakMap<ZoneData, Map<number, Dots>>()

/**
 * Joins blocks of step x step cells in one dot. It is land when a third of the block is land
 * or when it has an island. The time zone is the most common one among the land cells (or among all of them, at sea).
 * A time zone with rules of its own (offset of January and of July), like the one of Nepal, always gets a dot.
 */
export function dotsFor(data: ZoneData, step: number): Dots {
  let byStep = dotCache.get(data)
  if (!byStep) dotCache.set(data, (byStep = new Map()))
  const hit = byStep.get(step)
  if (hit) return hit
  const rows = Math.floor(data.rows / step)
  const cols = Math.floor(data.cols / step)
  const zone = new Uint16Array(rows * cols)
  const land = new Uint8Array(rows * cols)
  const need = Math.ceil((step * step) / 3)
  const seen: number[] = []
  const count: number[] = []
  for (let R = 0; R < rows; R++) {
    for (let C = 0; C < cols; C++) {
      let landCells = 0
      let isle = false
      for (let r = R * step; r < (R + 1) * step; r++) {
        for (let c = C * step; c < (C + 1) * step; c++) {
          const i = r * data.cols + c
          landCells += data.land[i]
          if (data.island[i]) isle = true
        }
      }
      const isLand = landCells >= need || isle
      seen.length = 0
      count.length = 0
      for (let r = R * step; r < (R + 1) * step; r++) {
        for (let c = C * step; c < (C + 1) * step; c++) {
          const i = r * data.cols + c
          if (isLand && !data.land[i]) continue
          const k = seen.indexOf(data.zone[i])
          if (k < 0) {
            seen.push(data.zone[i])
            count.push(1)
          } else count[k]++
        }
      }
      let best = 0
      for (let k = 1; k < seen.length; k++) if (count[k] > count[best]) best = k
      zone[R * cols + C] = seen[best]
      land[R * cols + C] = isLand ? 1 : 0
    }
  }

  // time zones that got lost and have no other one with the same rules get the dot of their city
  const year = new Date().getUTCFullYear()
  const jan = zoneOffsets(data, new Date(Date.UTC(year, 0, 15)))
  const jul = zoneOffsets(data, new Date(Date.UTC(year, 6, 15)))
  const rule = (z: number) => jan[z] * 10000 + jul[z]
  const shown = new Set<number>()
  zone.forEach((z) => shown.add(rule(z)))
  const cellOf = new Map<number, number>()
  for (let i = 0; i < data.zone.length; i++) {
    const z = data.zone[i]
    if (shown.has(rule(z))) continue
    const c = data.coords[z]
    const city = c ? Math.floor(data.top - c.lat) * data.cols + Math.min(data.cols - 1, Math.floor(c.lon + 180)) : -1
    if (!cellOf.has(z) || i === city || (data.land[i] && !data.land[cellOf.get(z)!] && cellOf.get(z) !== city)) cellOf.set(z, i)
  }
  for (const [z, i] of cellOf) {
    if (shown.has(rule(z))) continue
    const k = Math.min(rows - 1, Math.floor(Math.floor(i / data.cols) / step)) * cols + Math.min(cols - 1, Math.floor((i % data.cols) / step))
    zone[k] = z
    land[k] = data.land[i]
    shown.add(rule(z))
  }

  const out = { step, rows, cols, zone, land }
  byStep.set(step, out)
  return out
}

/* ---------- bands ---------- */

// When the keyboard picks a band, the first of these cities that is in it is used. The biggest ones come first.
const BIG_CITIES = [
  'America/New_York', 'America/Los_Angeles', 'America/Chicago', 'America/Mexico_City', 'America/Sao_Paulo', 'America/Bogota',
  'America/Denver', 'America/Phoenix', 'America/Halifax', 'America/St_Johns', 'America/Anchorage', 'Pacific/Honolulu',
  'Asia/Shanghai', 'Asia/Kolkata', 'Asia/Tokyo', 'Asia/Dhaka', 'Asia/Karachi', 'Europe/Moscow', 'Africa/Lagos', 'Europe/London',
  'Europe/Paris', 'Africa/Cairo', 'Asia/Bangkok', 'Asia/Tehran', 'Asia/Dubai', 'Africa/Nairobi', 'Africa/Johannesburg',
  'Asia/Kabul', 'Asia/Kathmandu', 'Asia/Yangon', 'Australia/Sydney', 'Australia/Brisbane', 'Australia/Adelaide',
  'Australia/Darwin', 'Pacific/Auckland', 'Pacific/Fiji', 'Pacific/Tongatapu',
]

export type Band = { offset: number; zone: number }

/** Bands that show on the map, from west to east, each one with the time zone that the keyboard picks in it. */
export function bandsOf(data: ZoneData, offsets: Int16Array, prefer: (number | undefined)[]): Band[] {
  const present = new Set<number>()
  const best = new Map<number, number>()
  const used = new Uint8Array(data.names.length)
  for (let i = 0; i < data.zone.length; i++) used[data.zone[i]] = 1
  used.forEach((u, z) => {
    if (!u) return
    const off = offsets[z]
    present.add(off)
    const cur = best.get(off)
    const etc = data.names[z].startsWith('Etc/')
    if (cur === undefined || (data.names[cur].startsWith('Etc/') && !etc) || (!etc && data.landCount[z] > data.landCount[cur])) best.set(off, z)
  })
  const choose = [...prefer, ...BIG_CITIES.map((n) => zoneIndex(data, n))]
  return [...present]
    .sort((a, b) => a - b)
    .map((offset) => {
      const z = choose.find((i) => i !== undefined && offsets[i] === offset)
      return { offset, zone: z ?? best.get(offset)! }
    })
}

/* ---------- clock ---------- */

/** Time in whole minutes: the one of `now` or the current one, which moves every minute. */
export function useMinute(now?: Date) {
  const fixed = now?.getTime()
  const [tick, setTick] = useState(() => Date.now())
  useEffect(() => {
    if (fixed !== undefined) return
    let id = 0
    const arm = () => {
      id = window.setTimeout(() => {
        setTick(Date.now())
        arm()
      }, 60_000 - (Date.now() % 60_000) + 50)
    }
    setTick(Date.now())
    arm()
    return () => clearTimeout(id)
  }, [fixed === undefined])
  return Math.floor((fixed ?? tick) / 60_000) * 60_000
}
