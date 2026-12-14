// Contas do FlowDiagram: onde fica cada nó e por onde passa cada ligação. Não desenha nada.

export type FlowKind = 'card' | 'hub' | 'meter' | 'queue' | 'dot'
export type FlowTone = 'default' | 'warn' | 'bad'
export type FlowLinkTone = 'primary' | 'coral' | 'amber' | 'neutral'

export type FlowNode = {
  id: string
  /** Coluna do nó, da esquerda para a direita. Os números não precisam ser seguidos. */
  column: number
  /**
   * O desenho do nó. `card` é uma caixa com título, texto e um valor à direita. `hub` é um círculo, para
   * quem controla ou divide o fluxo. `meter` é uma caixa com um anel de uso. `queue` é uma caixa com
   * blocos que enchem. `dot` é um ponto com rótulo. O padrão é `card`.
   */
  kind?: FlowKind
  title: string
  text?: string
  /** Número de destaque: à direita no `card` e no `queue`, dentro do anel no `meter`. */
  value?: string
  /** Texto pequeno embaixo do valor. No `meter` fica no pé da caixa. */
  caption?: string
  /** `warn` pinta de âmbar e `bad` de coral. */
  tone?: FlowTone
  /** Destaca a borda. No `hub` liga o anel que pulsa. */
  active?: boolean
  /** Esmaece o nó. */
  idle?: boolean
  /**
   * Com `false`, o nó não responde ao clique mesmo com `onNodeClick` ou `renderDetail`: o cursor não muda,
   * ele não vira botão na lista do teclado e não abre o painel. O padrão é `true`.
   */
  clickable?: boolean
  /** Etiqueta pequena no canto de cima. Vale no `card` e no `queue`. */
  badge?: string
  /** Para o `meter`. `markAt` é uma marca no anel, de 0 a 1, por exemplo o limite. */
  meter?: { value: number; max: number; markAt?: number }
  /** Para o `queue`: quanto da fila está cheia. */
  queue?: { value: number; max: number }
}

export type FlowLink = {
  from: string
  to: string
  tone?: FlowLinkTone
  /** Quanto passa pela ligação. Vira a quantidade de pontos andando, comparada com a maior taxa do diagrama. */
  rate?: number
  /** Ligação parada: fica tracejada e sem pontos. */
  held?: boolean
  label?: string
  /** Espessura da linha em px. O padrão é 2. */
  weight?: number
}

export type FlowBox = {
  id: string
  kind: FlowKind
  x: number
  cy: number
  w: number
  h: number
  scale: number
  /** Na grade, 1 é a fileira da frente. No 3D ela fica suspensa, e as ligações da de trás passam por baixo. */
  level?: number
}
export type FlowPoint = { x: number; y: number }
/** Onde o nó está agora: a esquerda, o meio na vertical e quanto do tamanho ele tem. */
export type FlowSpot = { x: number; cy: number; scale: number }
export type FlowCurve = { a: FlowPoint; c1: FlowPoint; c2: FlowPoint; b: FlowPoint }

const PAD = 16
const GAP_Y = 14
const GAP_X = 72
const MIN_FIT = 0.5
const LANE = 28
const MAX_DOTS = 6
// A grade: uma coluna só de cartões, com este tanto ou mais, vira duas fileiras.
const GRID_FROM = 6
const GRID_W = 180
const GRID_MIN_W = 150
const GRID_GAP_X = 14
const GRID_GAP_Y = 8
const GRID_MIN_H = 22

// Tamanho de cada tipo. `min` é até onde a largura encolhe quando o espaço é pouco.
const SIZE: Record<FlowKind, { w: number; h: number; min: number; shrinks: boolean }> = {
  card: { w: 240, h: 54, min: 150, shrinks: true },
  queue: { w: 240, h: 54, min: 150, shrinks: true },
  meter: { w: 220, h: 220, min: 180, shrinks: false },
  hub: { w: 92, h: 92, min: 92, shrinks: false },
  dot: { w: 16, h: 34, min: 16, shrinks: true },
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/**
 * Põe os nós em colunas. A primeira coluna fica à esquerda, a última à direita e o espaço que sobra é
 * dividido entre elas. Se a largura é pouca, as caixas ficam mais estreitas; se ainda não cabe, o desenho
 * inteiro encolhe (`zoom` menor que 1). Numa coluna com nós demais para a altura, os cartões encolhem
 * até a metade (`scale`).
 *
 * Uma coluna só de cartões, com 6 ou mais, vira uma grade de duas fileiras. Se a altura é pouca, os
 * cartões ficam mais baixos (`h` menor) em vez de menores. A fileira de trás fica meia linha abaixo, então as ligações
 * dela passam nos vãos da fileira da frente.
 */
export function flowLayout(nodes: FlowNode[], width: number, height: number): { boxes: FlowBox[]; zoom: number } {
  const seen = new Set<string>()
  const list = nodes.filter((n) => !seen.has(n.id) && seen.add(n.id))
  const columns = [...new Set(list.map((n) => n.column))].sort((a, b) => a - b)
  if (columns.length === 0 || width <= 0) return { boxes: [], zoom: 1 }
  const inColumn = columns.map((c) => list.filter((n) => n.column === c))
  const kindOf = (n: FlowNode) => n.kind ?? 'card'

  const inGrid = inColumn.map((items) => {
    return items.length >= GRID_FROM && items.every((n) => kindOf(n) === 'card')
  })
  let widths = inColumn.map((items, c) => (inGrid[c] ? 2 * GRID_W + GRID_GAP_X : Math.max(...items.map((n) => SIZE[kindOf(n)].w))))
  const mins = inColumn.map((items, c) => (inGrid[c] ? 2 * GRID_MIN_W + GRID_GAP_X : Math.max(...items.map((n) => SIZE[kindOf(n)].min))))
  const fixed = 2 * PAD + (columns.length - 1) * GAP_X
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
  let zoom = 1
  const over = fixed + sum(widths) - width
  if (over > 0) {
    const room = sum(widths) - sum(mins)
    if (over <= room) widths = widths.map((w, i) => w - ((w - mins[i]) * over) / room)
    else {
      widths = mins
      zoom = width / (fixed + sum(mins))
    }
  }
  // o desenho é feito nesta área e depois encolhido pelo zoom
  const areaW = width / zoom
  const areaH = height / zoom
  const gap = columns.length > 1 ? (areaW - 2 * PAD - sum(widths)) / (columns.length - 1) : 0

  const boxes: FlowBox[] = []
  let left = columns.length > 1 ? PAD : (areaW - widths[0]) / 2
  inColumn.forEach((items, c) => {
    if (inGrid[c]) {
      const rows = Math.ceil(items.length / 2)
      const room = areaH - 2 * PAD
      const h = clamp((room + GRID_GAP_Y) / (rows + 0.5) - GRID_GAP_Y, GRID_MIN_H, SIZE.card.h)
      const pitch = h + GRID_GAP_Y
      const tall = rows * pitch - GRID_GAP_Y + pitch / 2
      // se nem os cartões mais baixos cabem, a grade inteira encolhe
      const scale = Math.min(1, room / tall)
      const top = (areaH - tall * scale) / 2
      const w = (widths[c] - GRID_GAP_X) / 2
      // a fileira da frente é a do lado para onde as ligações vão: a direita, menos na última coluna
      const frontRight = !(c === columns.length - 1 && c > 0)
      items.forEach((n, i) => {
        const front = i % 2 === 0
        const y = top + (Math.floor(i / 2) * pitch + (front ? 0 : pitch / 2)) * scale
        boxes.push({ id: n.id, kind: 'card', x: left + (front === frontRight ? w + GRID_GAP_X : 0), cy: y + (h * scale) / 2, w, h, scale, level: front ? 1 : 0 })
      })
      left += widths[c] + gap
      return
    }
    const sizes = items.map((n) => SIZE[kindOf(n)])
    const still = sum(sizes.filter((s) => !s.shrinks).map((s) => s.h))
    const loose = sum(sizes.filter((s) => s.shrinks).map((s) => s.h)) + GAP_Y * (items.length - 1)
    const fit = loose > 0 ? clamp((areaH - 2 * PAD - still) / loose, MIN_FIT, 1) : 1
    let y = (areaH - still - loose * fit) / 2
    items.forEach((n, i) => {
      const size = sizes[i]
      const scale = size.shrinks ? fit : 1
      const w = Math.min(size.w, widths[c])
      boxes.push({ id: n.id, kind: kindOf(n), x: left + (widths[c] - w) / 2, cy: y + (size.h * scale) / 2, w, h: size.h, scale })
      y += size.h * scale + GAP_Y * fit
    })
    left += widths[c] + gap
  })
  return { boxes, zoom }
}

/** Ligações entre os mesmos dois nós viram faixas paralelas. Devolve quanto cada uma sai do meio, em px. */
export function laneShifts(links: FlowLink[]): number[] {
  const groups = new Map<string, number[]>()
  links.forEach((l, i) => {
    const key = `${l.from}>${l.to}`
    groups.set(key, [...(groups.get(key) ?? []), i])
  })
  const shifts = links.map(() => 0)
  for (const members of groups.values()) members.forEach((index, k) => (shifts[index] = (k - (members.length - 1) / 2) * LANE))
  return shifts
}

/** O ponto da borda do nó de onde sai, ou onde chega, uma ligação. */
function anchor(box: FlowBox, spot: FlowSpot, side: 'left' | 'right', shift: number): FlowPoint {
  const w = box.w * spot.scale
  const h = box.h * spot.scale
  const out = side === 'right' ? 1 : -1
  if (box.kind === 'hub') {
    const r = w / 2
    const dy = clamp(shift, 6 - r, r - 6)
    return { x: spot.x + r + out * Math.sqrt(r * r - dy * dy), y: spot.cy + dy }
  }
  if (box.kind === 'dot') return { x: spot.x + w / 2 + out * 6 * spot.scale, y: spot.cy }
  return { x: side === 'right' ? spot.x + w : spot.x, y: spot.cy + clamp(shift, 10 - h / 2, h / 2 - 10) }
}

/** A curva em S de uma ligação, da borda de um nó até a borda do outro. */
export function linkCurve(from: FlowBox, fromSpot: FlowSpot, to: FlowBox, toSpot: FlowSpot, shift: number): FlowCurve {
  const forward = fromSpot.x + (from.w * fromSpot.scale) / 2 <= toSpot.x + (to.w * toSpot.scale) / 2
  const a = anchor(from, fromSpot, forward ? 'right' : 'left', shift)
  const b = anchor(to, toSpot, forward ? 'left' : 'right', shift)
  const mid = (a.x + b.x) / 2
  return { a, b, c1: { x: mid, y: a.y }, c2: { x: mid, y: b.y } }
}

/** O ponto da curva em t, de 0 a 1. */
export function curveAt(c: FlowCurve, t: number): FlowPoint {
  const u = 1 - t
  const k = (p0: number, p1: number, p2: number, p3: number) => u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3
  return { x: k(c.a.x, c.c1.x, c.c2.x, c.b.x), y: k(c.a.y, c.c1.y, c.c2.y, c.b.y) }
}

/** Quantos pontos andam numa ligação: mais pontos para uma taxa maior, comparada com a maior do diagrama. */
export function dotCount(link: FlowLink, maxRate: number): number {
  if (link.held || !link.rate || link.rate <= 0 || maxRate <= 0) return 0
  return clamp(Math.ceil((link.rate / maxRate) * MAX_DOTS), 1, MAX_DOTS)
}
