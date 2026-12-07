// Gera src/kit/tzdata.ts, os dados do TimeZoneMap. Roda uma vez, quando sair um tzdata novo.
//
// Baixe antes, cada um na sua pasta:
//   1. Fusos com o mar, timezone-boundary-builder (ODbL):
//      https://github.com/evansiroky/timezone-boundary-builder/releases (timezones-with-oceans.geojson.zip)
//      Descompacte. O arquivo de dentro se chama combined-with-oceans.json.
//   2. Terra, Natural Earth 1:50m (domínio público):
//      https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson
//   3. tzdata do IANA (domínio público): https://data.iana.org/time-zones/tzdata-latest.tar.gz
//      Descompacte numa pasta. Daqui saem zone.tab, zone1970.tab e os apelidos (linhas Link).
//
// Depois:
//   node --max-old-space-size=8192 scripts/build-timezones.mjs <combined-with-oceans.json> <ne_50m_land.geojson> <pasta do tzdata>
//
// A grade tem 1 grau. Cada ponto guarda o fuso IANA do centro dele e se o centro é terra.
// A cidade de cada fuso (zone.tab) sempre vira um ponto de terra, para as ilhas pequenas não sumirem.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [boundsFile, landFile, tzdir] = process.argv.slice(2)
if (!boundsFile || !landFile || !tzdir) {
  console.error('Uso: node scripts/build-timezones.mjs <combined-with-oceans.json> <ne_50m_land.geojson> <pasta do tzdata>')
  process.exit(1)
}

const TOP = 84
const ROWS = 144 // até -60, sem a Antártida
const COLS = 360

/* ---------- grade ---------- */

// Preenche as células cujo centro fica dentro do polígono (regra par e ímpar, então os buracos funcionam).
function fillPolygon(rings, set) {
  const rows = new Map()
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[j]
      const [x2, y2] = ring[i]
      if (y1 === y2) continue
      const lo = Math.min(y1, y2)
      const hi = Math.max(y1, y2)
      // linhas com o centro em [lo, hi); o centro da linha r fica em TOP - r - 0.5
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
      // o centro da coluna c fica em c - 179.5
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

console.log('lendo os fusos...')
const bounds = JSON.parse(readFileSync(boundsFile, 'utf8'))
const zoneOf = new Array(ROWS * COLS).fill(null)
// o mar primeiro, a terra por cima
const features = [...bounds.features].sort((a, b) => Number(!a.properties.tzid.startsWith('Etc/')) - Number(!b.properties.tzid.startsWith('Etc/')))
for (const f of features) {
  const id = f.properties.tzid
  eachPolygon(f.geometry, (rings) => fillPolygon(rings, (i) => (zoneOf[i] = id)))
}
// o que sobrar (quase nada) recebe o fuso náutico da longitude
const nautical = (lon) => {
  const n = Math.round(lon / 15)
  return n === 0 ? 'Etc/GMT' : `Etc/GMT${n > 0 ? '-' : '+'}${Math.abs(n)}`
}
for (let i = 0; i < zoneOf.length; i++) if (!zoneOf[i]) zoneOf[i] = nautical((i % COLS) - 179.5)

console.log('lendo a terra...')
const landGeo = JSON.parse(readFileSync(landFile, 'utf8'))
const land = new Uint8Array(ROWS * COLS)
for (const f of landGeo.features) eachPolygon(f.geometry, (rings) => fillPolygon(rings, (i) => (land[i] = 1)))

/* ---------- tzdata ---------- */

const coords = new Map()
const parseCoord = (s) => {
  // ±DDMM±DDDMM ou ±DDMMSS±DDDMMSS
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

// Link dá os apelidos. Zone dá o offset padrão de hoje: é o STDOFF da última linha da zona.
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

/* ---------- offsets, para decidir e para o plano B do navegador ---------- */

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

/* ---------- cidades viram terra ---------- */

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

/* ---------- saída ---------- */

const names = [...new Set([...zoneOf, ...coords.keys()])].sort()
const index = new Map(names.map((n, i) => [n, i]))

// zonas na grade sem cidade (fora as náuticas) ficam no meio das suas células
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
  console.log(`sem cidade no zone.tab, uso o meio: ${z}`)
}

const coordText = names.map((n) => (coords.has(n) ? coords.get(n).map((v) => Math.round(v * 10)).join(',') : '')).join(';')

// offset padrão de cada zona, em quartos de hora, para navegador que não conhece o nome
const std = names.map((n) => {
  let z = n
  for (let k = 0; k < 5 && !stdoff.has(z) && links.has(z); k++) z = links.get(z)
  if (!stdoff.has(z)) console.log(`sem offset no tzdata: ${n}`)
  return Math.round((stdoff.get(z) ?? 0) / 15)
})

// apelidos que apontam para uma zona da lista
const aliases = []
for (const from of [...links.keys()].sort()) {
  if (index.has(from)) continue
  let to = from
  for (let k = 0; k < 5 && !index.has(to) && links.has(to); k++) to = links.get(to)
  if (index.has(to)) aliases.push(`${from}:${index.get(to)}`)
}

// grade em sequências: valor (zona * 2 + terra) e quantas células seguidas
const grid = []
for (let i = 0; i < zoneOf.length; ) {
  const v = index.get(zoneOf[i]) * 2 + land[i]
  let n = 1
  while (i + n < zoneOf.length && index.get(zoneOf[i + n]) * 2 + land[i + n] === v) n++
  grid.push(v, n)
  i += n
}

const out = `// Gerado por scripts/build-timezones.mjs. Não edite à mão.
// Fusos: timezone-boundary-builder ${bounds.features.length} zonas, © OpenStreetMap contributors, ODbL (https://opendatacommons.org/licenses/odbl/).
// Terra: Natural Earth 1:50m, domínio público. Cidades e apelidos: tzdata ${tzVersion} do IANA, domínio público.
/* eslint-disable */

/** Linha 0 começa nesta latitude; cada célula tem 1 grau. */
export const TZ_TOP = ${TOP}
export const TZ_ROWS = ${ROWS}
export const TZ_COLS = ${COLS}
export const TZ_VERSION = '${tzVersion}'

/** Nomes IANA, separados por espaço. */
export const TZ_NAMES = '${names.join(' ')}'

/** Cidade de cada nome, em décimos de grau (lat,lon), separadas por ';'. Vazio quando não tem. */
export const TZ_COORDS = '${coordText}'

/** Offset padrão de cada nome, em quartos de hora. Só vale quando o navegador não conhece o nome. */
export const TZ_STD = [${std.join(',')}]

/** Apelidos (Link do tzdata), no formato nome:índice. */
export const TZ_ALIASES = '${aliases.join(' ')}'

/** Células que são ilhas pequenas (a cidade do fuso caiu no mar). */
export const TZ_ISLANDS = [${islands.sort((a, b) => a - b).join(',')}]

/** Grade em sequências: valor (índice do nome * 2 + 1 se for terra) e tamanho. */
export const TZ_GRID = [${grid.join(',')}]
`
writeFileSync('src/kit/tzdata.ts', out)
console.log(`${names.length} nomes, ${aliases.length} apelidos, ${islands.length} ilhas, ${grid.length / 2} sequências, ${out.length} bytes`)
