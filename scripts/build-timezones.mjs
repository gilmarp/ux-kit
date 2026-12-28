// Builds src/kit/tzdata.ts, the data of the TimeZoneMap. Run it once, when a new tzdata comes out.
//
// Download these first, each one in its own folder:
//   1. Time zones with the sea, timezone-boundary-builder (ODbL):
//      https://github.com/evansiroky/timezone-boundary-builder/releases (timezones-with-oceans.geojson.zip)
//      Unzip it. The file inside is called combined-with-oceans.json.
//   2. Land, Natural Earth 1:50m (public domain):
//      https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson
//   3. IANA tzdata (public domain): https://data.iana.org/time-zones/tzdata-latest.tar.gz
//      Unpack it in a folder. zone.tab, zone1970.tab and the aliases (Link lines) come from here.
//
// Then:
//   node --max-old-space-size=8192 scripts/build-timezones.mjs <combined-with-oceans.json> <ne_50m_land.geojson> <tzdata folder>
//
// The grid is 1 degree. Each point keeps the IANA time zone of its center and if the center is land.
// The city of each time zone (zone.tab) always becomes a land point, so the small islands do not go away.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [boundsFile, landFile, tzdir] = process.argv.slice(2)
if (!boundsFile || !landFile || !tzdir) {
  console.error('Usage: node scripts/build-timezones.mjs <combined-with-oceans.json> <ne_50m_land.geojson> <tzdata folder>')
  process.exit(1)
}

const TOP = 84
const ROWS = 144 // down to -60, without Antarctica
const COLS = 360

/* ---------- grid ---------- */

// Fills the cells whose center is inside the polygon (even-odd rule, so the holes work).
function fillPolygon(rings, set) {
  const rows = new Map()
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[j]
      const [x2, y2] = ring[i]
      if (y1 === y2) continue
      const lo = Math.min(y1, y2)
      const hi = Math.max(y1, y2)
      // rows with the center in [lo, hi); the center of row r is at TOP - r - 0.5
      const first = Math.max(0, Math.floor(TOP - 0.5 - hi) + 1)
      const last = Math.min(ROWS - 1, Math.floor(TOP - 0.5 - lo))
      for (let r = first; r <= last; r++) {
        const lat = TOP - 0.5 - r
        const x = x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1)
        let xs = rows.get(r)
        if (!xs) rows.set(r, (xs = []))
        xs.push(x)
      }
    }
  }
  for (const [r, xs] of rows) {
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      // the center of column c is at c - 179.5
      const from = Math.max(0, Math.ceil(xs[k] + 179.5))
      const to = Math.min(COLS - 1, Math.ceil(xs[k + 1] + 179.5) - 1)
      for (let c = from; c <= to; c++) set(r * COLS + c)
    }
  }
}

function eachPolygon(geometry, fn) {
  if (geometry.type === 'Polygon') fn(geometry.coordinates)
  else if (geometry.type === 'MultiPolygon') geometry.coordinates.forEach(fn)
}

console.log('reading the time zones...')
const bounds = JSON.parse(readFileSync(boundsFile, 'utf8'))
const zoneOf = new Array(ROWS * COLS).fill(null)
// the sea first, the land on top
const features = [...bounds.features].sort((a, b) => Number(!a.properties.tzid.startsWith('Etc/')) - Number(!b.properties.tzid.startsWith('Etc/')))
for (const f of features) {
  const id = f.properties.tzid
  eachPolygon(f.geometry, (rings) => fillPolygon(rings, (i) => (zoneOf[i] = id)))
}
// what is left (almost nothing) gets the nautical time zone of the longitude
const nautical = (lon) => {
  const n = Math.round(lon / 15)
  return n === 0 ? 'Etc/GMT' : `Etc/GMT${n > 0 ? '-' : '+'}${Math.abs(n)}`
}
for (let i = 0; i < zoneOf.length; i++) if (!zoneOf[i]) zoneOf[i] = nautical((i % COLS) - 179.5)

console.log('reading the land...')
const landGeo = JSON.parse(readFileSync(landFile, 'utf8'))
const land = new Uint8Array(ROWS * COLS)
for (const f of landGeo.features) eachPolygon(f.geometry, (rings) => fillPolygon(rings, (i) => (land[i] = 1)))

/* ---------- tzdata ---------- */

const coords = new Map()
const parseCoord = (s) => {
  // ±DDMM±DDDMM or ±DDMMSS±DDDMMSS
  const m = /^([+-])(\d{2})(\d{2})(\d{2})?([+-])(\d{3})(\d{2})(\d{2})?$/.exec(s)
  const lat = (m[1] === '-' ? -1 : 1) * (+m[2] + +m[3] / 60 + +(m[4] ?? 0) / 3600)
  const lon = (m[5] === '-' ? -1 : 1) * (+m[6] + +m[7] / 60 + +(m[8] ?? 0) / 3600)
  return [lat, lon]
}
for (const tab of ['zone1970.tab', 'zone.tab']) {
  for (const line of readFileSync(join(tzdir, tab), 'utf8').split('\n')) {
    if (!line || line.startsWith('#')) continue
    const [, coord, zone] = line.split('\t')
    if (!coords.has(zone)) coords.set(zone, parseCoord(coord))
  }
}

// Link gives the aliases. Zone gives the standard offset of today: it is the STDOFF of the last line of the zone.
const links = new Map()
const stdoff = new Map()
const toMinutes = (s) => {
  const neg = s.startsWith('-')
  const [h, m = 0] = s.replace('-', '').split(':').map(Number)
  return (neg ? -1 : 1) * (h * 60 + m)
}
for (const file of ['africa', 'antarctica', 'asia', 'australasia', 'backward', 'etcetera', 'europe', 'northamerica', 'southamerica']) {
  let zone = null
  for (const raw of readFileSync(join(tzdir, file), 'utf8').split('\n')) {
    const line = raw.replace(/#.*/, '')
    if (!line.trim()) continue
    const link = /^Link\s+(\S+)\s+(\S+)/.exec(line)
    if (link) links.set(link[2], link[1])
    const head = /^Zone\s+(\S+)\s+(.*)$/.exec(line)
    const rest = head ? head[2] : zone && /^\s+\S/.test(line) ? line.trim() : null
    if (head) zone = head[1]
    else if (!rest) zone = null
    if (rest) stdoff.set(zone, toMinutes(rest.split(/\s+/)[0]))
  }
}
const tzVersion = readFileSync(join(tzdir, 'version'), 'utf8').trim()

/* ---------- offsets, to decide and for the plan B of the browser ---------- */

function offsetAt(zone, date) {
  try {
    const name = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' }).formatToParts(date).find((p) => p.type === 'timeZoneName').value
    const m = /GMT([+-])(\d{2}):(\d{2})/.exec(name)
    return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0
  } catch {
    return null
  }
}
const JAN = new Date(Date.UTC(2026, 0, 15, 12))
const JUL = new Date(Date.UTC(2026, 6, 15, 12))
const sameRules = (a, b) => offsetAt(a, JAN) === offsetAt(b, JAN) && offsetAt(a, JUL) === offsetAt(b, JUL)

/* ---------- cities become land ---------- */

const cellOf = (lat, lon) => {
  const r = Math.floor(TOP - lat)
  const c = Math.min(COLS - 1, Math.floor(lon + 180))
  return r >= 0 && r < ROWS ? r * COLS + c : -1
}
const cellCount = new Map()
for (const z of zoneOf) cellCount.set(z, (cellCount.get(z) ?? 0) + 1)
const islands = []
for (const [zone, [lat, lon]] of coords) {
  const i = cellOf(lat, lon)
  if (i < 0) continue
  const here = zoneOf[i]
  const lost = !cellCount.has(zone) && !sameRules(zone, here)
  if (here !== zone && (here.startsWith('Etc/') || lost)) {
    cellCount.set(here, cellCount.get(here) - 1)
    cellCount.set(zone, (cellCount.get(zone) ?? 0) + 1)
    zoneOf[i] = zone
  }
  if (!land[i]) {
    land[i] = 1
    islands.push(i)
  }
}

/* ---------- output ---------- */

const names = [...new Set([...zoneOf, ...coords.keys()])].sort()
const index = new Map(names.map((n, i) => [n, i]))

// zones in the grid with no city (except the nautical ones) go in the middle of their cells
const sums = new Map()
zoneOf.forEach((z, i) => {
  if (coords.has(z) || z.startsWith('Etc/')) return
  const s = sums.get(z) ?? [0, 0, 0]
  s[0] += TOP - 0.5 - Math.floor(i / COLS)
  s[1] += (i % COLS) - 179.5
  s[2]++
  sums.set(z, s)
})
for (const [z, [a, b, n]] of sums) {
  coords.set(z, [a / n, b / n])
  console.log(`no city in zone.tab, using the middle: ${z}`)
}

const coordText = names.map((n) => (coords.has(n) ? coords.get(n).map((v) => Math.round(v * 10)).join(',') : '')).join(';')

// standard offset of each zone, in quarters of an hour, for a browser that does not know the name
const std = names.map((n) => {
  let z = n
  for (let k = 0; k < 5 && !stdoff.has(z) && links.has(z); k++) z = links.get(z)
  if (!stdoff.has(z)) console.log(`no offset in tzdata: ${n}`)
  return Math.round((stdoff.get(z) ?? 0) / 15)
})

// aliases that point to a zone in the list
const aliases = []
for (const from of [...links.keys()].sort()) {
  if (index.has(from)) continue
  let to = from
  for (let k = 0; k < 5 && !index.has(to) && links.has(to); k++) to = links.get(to)
  if (index.has(to)) aliases.push(`${from}:${index.get(to)}`)
}

// grid in runs: value (zone * 2 + land) and how many cells in a row
const grid = []
for (let i = 0; i < zoneOf.length; ) {
  const v = index.get(zoneOf[i]) * 2 + land[i]
  let n = 1
  while (i + n < zoneOf.length && index.get(zoneOf[i + n]) * 2 + land[i + n] === v) n++
  grid.push(v, n)
  i += n
}

const out = `// Built by scripts/build-timezones.mjs. Do not edit by hand.
// Time zones: timezone-boundary-builder ${bounds.features.length} zones, © OpenStreetMap contributors, ODbL (https://opendatacommons.org/licenses/odbl/).
// Land: Natural Earth 1:50m, public domain. Cities and aliases: IANA tzdata ${tzVersion}, public domain.
/* eslint-disable */

/** Row 0 starts at this latitude; each cell is 1 degree. */
export const TZ_TOP = ${TOP}
export const TZ_ROWS = ${ROWS}
export const TZ_COLS = ${COLS}
export const TZ_VERSION = '${tzVersion}'

/** IANA names, separated by a space. */
export const TZ_NAMES = '${names.join(' ')}'

/** City of each name, in tenths of a degree (lat,lon), separated by ';'. Empty when there is none. */
export const TZ_COORDS = '${coordText}'

/** Standard offset of each name, in quarters of an hour. Used only when the browser does not know the name. */
export const TZ_STD = [${std.join(',')}]

/** Aliases (Link in tzdata), in the format name:index. */
export const TZ_ALIASES = '${aliases.join(' ')}'

/** Cells that are small islands (the city of the time zone fell in the sea). */
export const TZ_ISLANDS = [${islands.sort((a, b) => a - b).join(',')}]

/** Grid in runs: value (index of the name * 2 + 1 if it is land) and length. */
export const TZ_GRID = [${grid.join(',')}]
`
writeFileSync('src/kit/tzdata.ts', out)
console.log(`${names.length} names, ${aliases.length} aliases, ${islands.length} islands, ${grid.length / 2} runs, ${out.length} bytes`)
