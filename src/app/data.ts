import type { GlobePoint, GlobeRoute, HeatRow, RouteRow, GaugeSlice } from '../kit'

/* Dados de exemplo, todos inventados. Não existe companhia, voo ou hotel real aqui. */

export type PageId = 'voos' | 'reservas' | 'hoteis' | 'receita'

export const USER = { name: 'Lia Monteiro', role: 'Operações de rede' }

export const HERO: Record<PageId, { title: string; sub: string; count: string; counters: { label: string; value: string; caption: string }[] }> = {
  voos: {
    title: 'Céu limpo em toda a malha',
    sub: '46 aeronaves no ar, dois atrasos sendo tratados pela central de São Paulo.',
    count: '13 voos',
    counters: [
      { label: 'No ar', value: '46', caption: 'de 52 programadas' },
      { label: 'Pontualidade', value: '93,6%', caption: '+1,8 pt sobre segunda' },
      { label: 'Voando hoje', value: '7.248', caption: 'passageiros' },
    ],
  },
  reservas: {
    title: 'Reservas acima da semana passada',
    sub: 'O lazer de longa distância puxa a procura, com Lisboa e Miami na frente.',
    count: '12 reservas',
    counters: [
      { label: 'Novas hoje', value: '1.316', caption: '+18% sobre a última terça' },
      { label: 'Conversão', value: '4,6%', caption: 'site e aplicativo' },
      { label: 'Ticket médio', value: '2.840', caption: 'R$ por reserva' },
    ],
  },
  hoteis: {
    title: 'Hospedagens parceiras lotando para o verão',
    sub: 'Quatro parceiros principais acima de 70% de ocupação nas próximas duas semanas.',
    count: '4 hotéis parceiros',
    counters: [
      { label: 'Ocupação', value: '81%', caption: 'em 24 parceiros' },
      { label: 'Diárias', value: '3.560', caption: 'vendidas no mês' },
      { label: 'Nota dos hóspedes', value: '4,8', caption: 'em 1.906 avaliações' },
    ],
  },
  receita: {
    title: 'O mês caminha para um recorde',
    sub: 'A receita subiu 12,4% no ano, e os serviços extras são o que mais cresce.',
    count: '8 rotas',
    counters: [
      { label: 'Mês até hoje', value: '84,2M', caption: 'R$, +12,4% no ano' },
      { label: 'Extras', value: '13,1M', caption: '15,6% da receita' },
      { label: 'Tarifa média', value: '1.920', caption: 'R$, +4,7%' },
    ],
  },
}

/* ---------- Voos ---------- */
export const AIRPORTS: GlobePoint[] = [
  { id: 'GRU', lat: -23.43, lon: -46.47, kind: 'hub' },
  { id: 'REC', lat: -8.13, lon: -34.92, kind: 'hub' },
  { id: 'LIS', lat: 38.77, lon: -9.13 },
  { id: 'MAD', lat: 40.47, lon: -3.57, kind: 'delay' },
  { id: 'CDG', lat: 49.0, lon: 2.55 },
  { id: 'MIA', lat: 25.79, lon: -80.29 },
  { id: 'JFK', lat: 40.64, lon: -73.78, kind: 'delay' },
  { id: 'MEX', lat: 19.44, lon: -99.07 },
  { id: 'BOG', lat: 4.7, lon: -74.15 },
  { id: 'LIM', lat: -12.02, lon: -77.11 },
  { id: 'SCL', lat: -33.39, lon: -70.79 },
  { id: 'EZE', lat: -34.82, lon: -58.54 },
  { id: 'MAO', lat: -3.04, lon: -60.05 },
  { id: 'JNB', lat: -26.14, lon: 28.25 },
]

export const ROUTES: GlobeRoute[] = [
  { from: 'GRU', to: 'LIS', status: 'focus', label: 'RT 902', progress: 0.46 },
  { from: 'GRU', to: 'MIA', progress: 0.7 },
  { from: 'GRU', to: 'JFK', status: 'delay', progress: 0.25 },
  { from: 'GRU', to: 'MEX', progress: 0.55 },
  { from: 'GRU', to: 'BOG', progress: 0.4 },
  { from: 'GRU', to: 'LIM', progress: 0.62 },
  { from: 'GRU', to: 'SCL', progress: 0.5 },
  { from: 'GRU', to: 'EZE', progress: 0.35 },
  { from: 'GRU', to: 'MAO', progress: 0.6 },
  { from: 'GRU', to: 'JNB', progress: 0.58 },
  { from: 'GRU', to: 'CDG', progress: 0.72 },
  { from: 'REC', to: 'LIS', progress: 0.3 },
  { from: 'REC', to: 'MAD', status: 'delay', progress: 0.52 },
]

export const LOAD = { total: 86.4, delta: 2.1, cabins: [
  { label: 'Executiva', value: 78, tone: 'amber' as const },
  { label: 'Premium', value: 84, tone: 'mint' as const },
  { label: 'Econômica', value: 89, tone: 'white' as const },
] }

export type DepStatus = 'embarque' | 'pontual' | 'atrasado'
export const DEPARTURES: { code: string; plane: string; from: string; to: string; time: string; status: DepStatus; note: string; progress: number }[] = [
  { code: 'RT 508', plane: 'A321XLR', from: 'GRU', to: 'LIS', time: '14:05 às 05:10', status: 'embarque', note: 'Portão B12', progress: 0.04 },
  { code: 'RT 214', plane: 'E195-E2', from: 'GRU', to: 'EZE', time: '12:10 às 15:05', status: 'pontual', note: 'Pousa em 28 min', progress: 0.82 },
  { code: 'RT 117', plane: 'A320neo', from: 'REC', to: 'MAD', time: '12:45 às 02:50', status: 'atrasado', note: '+35 min, tripulação', progress: 0.3 },
  { code: 'RT 330', plane: 'A320neo', from: 'GRU', to: 'SCL', time: '13:20 às 17:30', status: 'pontual', note: 'Pousa em 2h 10', progress: 0.45 },
  { code: 'RT 761', plane: 'B787-9', from: 'GRU', to: 'JFK', time: '11:30 às 20:20', status: 'atrasado', note: '+20 min, clima', progress: 0.55 },
  { code: 'RT 642', plane: 'E195-E2', from: 'GRU', to: 'MAO', time: '14:40 às 18:35', status: 'embarque', note: 'Portão A04', progress: 0.02 },
]

export const SEATS = { boarded: 83, checked: 62, free: 27, full: 84 }

/* ---------- Reservas ---------- */
const wave = (n: number, base: number, amp: number, phase: number, trend: number) =>
  Array.from({ length: n }, (_, i) => Math.round(base + Math.sin(i / 2.3 + phase) * amp + Math.sin(i / 0.9 + phase) * amp * 0.3 + i * trend))

export const TREND = {
  labels: Array.from({ length: 31 }, (_, i) => (({ 0: '28 out', 5: '2 nov', 10: '7 nov', 15: '12 nov', 20: '17 nov', 25: '22 nov', 30: 'Hoje' }) as Record<number, string>)[i] ?? ''),
  bookings: { now: wave(31, 820, 80, 0.4, 9), prev: wave(31, 760, 70, 1.1, 4), max: 1600, total: '28.940', delta: 19.7 },
  revenue: { now: Array.from({ length: 31 }, (_, i) => 2.0 + Math.sin(i / 2.6) * 0.3 + i * 0.03), prev: Array.from({ length: 31 }, (_, i) => 1.9 + Math.sin(i / 2.2 + 1) * 0.25 + i * 0.012), max: 4, total: 'R$ 78,6M', delta: 14.2 },
}

export type BookingStatus = 'confirmada' | 'pendente' | 'cancelada'
export type Booking = {
  ref: string
  name: string
  extra: number
  from: string
  fromCity: string
  to: string
  toCity: string
  date: string
  day: string
  departs: string
  boarding: string
  pax: number
  cabin: 'Executiva' | 'Econômica' | 'Premium'
  status: BookingStatus
  total: string
  flight: string
  gate: string
  seat: string
  bags: number
}

export const BOOKINGS: Booking[] = [
  { ref: 'K7Q2MX', name: 'Amélia Duarte', extra: 1, from: 'GRU', fromCity: 'São Paulo', to: 'LIS', toCity: 'Lisboa', date: '2 dez, 14:05', day: '2 dez', departs: '14:05', boarding: '13:25', pax: 2, cabin: 'Executiva', status: 'confirmada', total: 'R$ 38.640', flight: 'RT 508', gate: 'B12', seat: '2A', bags: 2 },
  { ref: 'Z8C1VN', name: 'Priscila Ramos', extra: 1, from: 'GRU', fromCity: 'São Paulo', to: 'MIA', toCity: 'Miami', date: '12 dez, 08:40', day: '12 dez', departs: '08:40', boarding: '08:00', pax: 2, cabin: 'Executiva', status: 'confirmada', total: 'R$ 31.280', flight: 'RT 440', gate: 'C03', seat: '4K', bags: 3 },
  { ref: 'B9X3QA', name: 'Sofia Marques', extra: 2, from: 'REC', fromCity: 'Recife', to: 'MAD', toCity: 'Madri', date: '29 nov, 11:05', day: '29 nov', departs: '11:05', boarding: '10:25', pax: 3, cabin: 'Econômica', status: 'pendente', total: 'R$ 12.370', flight: 'RT 117', gate: 'A07', seat: '23C', bags: 3 },
  { ref: 'M4T7LD', name: 'Nuno Barreto', extra: 0, from: 'GRU', fromCity: 'São Paulo', to: 'SCL', toCity: 'Santiago', date: '30 nov, 13:20', day: '30 nov', departs: '13:20', boarding: '12:45', pax: 1, cabin: 'Premium', status: 'confirmada', total: 'R$ 4.180', flight: 'RT 330', gate: 'B02', seat: '9F', bags: 1 },
  { ref: 'H2W9RS', name: 'Isabel Costa', extra: 3, from: 'GRU', fromCity: 'São Paulo', to: 'JFK', toCity: 'Nova York', date: '5 dez, 22:15', day: '5 dez', departs: '22:15', boarding: '21:30', pax: 4, cabin: 'Econômica', status: 'cancelada', total: 'R$ 19.920', flight: 'RT 761', gate: 'D11', seat: '31A', bags: 4 },
]
export const BOOKING_COUNTS = { todas: 12, confirmada: 9, pendente: 2, cancelada: 1 }

/* ---------- Hotéis ---------- */
export const HOTELS = [
  { scene: 'praia' as const, name: 'Pousada Maré Alta', place: 'Fernando de Noronha, PE', rating: 4.9, reviews: 412, delta: 6, occ: 92, note: '34 de 37 bangalôs reservados hoje', price: 'R$ 2.180', alert: true },
  { scene: 'serra' as const, name: 'Refúgio da Serra', place: 'Campos do Jordão, SP', rating: 4.8, reviews: 286, delta: 11, occ: 78, note: '21 de 27 quartos reservados hoje', price: 'R$ 940', alert: false },
  { scene: 'cidade' as const, name: 'Casa do Largo', place: 'Pelourinho, Salvador', rating: 4.7, reviews: 538, delta: 3, occ: 85, note: '40 de 47 quartos reservados hoje', price: 'R$ 610', alert: false },
  { scene: 'dunas' as const, name: 'Vila das Dunas', place: 'Jericoacoara, CE', rating: 4.8, reviews: 197, delta: 9, occ: 71, note: '12 de 17 suítes reservadas hoje', price: 'R$ 760', alert: false },
]

const DOW = ['sáb', 'dom', 'seg', 'ter', 'qua', 'qui', 'sex']
export const FORECAST_COLS = Array.from({ length: 14 }, (_, i) => ({ top: DOW[i % 7], bottom: String(((27 + i) % 30) + 1) }))
export const FORECAST: HeatRow[] = [
  { label: 'Pousada Maré Alta', values: [92, 94, 95, 97, 98, 96, 93, 91, 94, 96, 99, 100, 98, 95] },
  { label: 'Refúgio da Serra', values: [78, 74, 72, 80, 88, 91, 84, 70, 68, 73, 82, 90, 94, 86] },
  { label: 'Casa do Largo', values: [85, 82, 80, 84, 93, 95, 88, 79, 77, 81, 86, 94, 96, 89] },
  { label: 'Vila das Dunas', values: [71, 69, 66, 72, 84, 88, 80, 65, 62, 68, 74, 86, 90, 82] },
  { label: 'Recanto do Farol', values: [68, 70, 73, 75, 82, 85, 79, 72, 70, 74, 78, 84, 88, 83] },
  { label: 'Hotel Beira-Rio', values: [74, 71, 69, 76, 86, 90, 82, 73, 70, 75, 80, 89, 92, 85] },
]

export const REVIEWS = [
  { name: 'Priscila Ramos', hotel: 'Pousada Maré Alta', stars: 5, text: 'O transfer casou com o voo no minuto. Acordamos com tartarugas passando embaixo do deque.' },
  { name: 'Nuno Barreto', hotel: 'Refúgio da Serra', stars: 5, text: 'Lareira, sauna e um fondue que valeu a viagem. Dez minutos a pé do teleférico.' },
  { name: 'Isabel Costa', hotel: 'Casa do Largo', stars: 4, text: 'A vista do terraço é linda. O largo tem música até tarde no fim de semana.' },
]

/* ---------- Receita ---------- */
export const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const REVENUE = {
  year: [52, 48, 56, 61, 66, 78, 92, 95, 79, 81, 84, null] as (number | null)[],
  forecast: [null, null, null, null, null, null, null, null, null, null, 84, 97] as (number | null)[],
  last: [50, 47, 52, 56, 60, 70, 82, 84, 74, 73, 76, 86],
  total: 'R$ 792,4M',
  delta: 12.4,
}

export const ANCILLARY: GaugeSlice[] = [
  { label: 'Bagagem despachada', value: 34, color: '#f1c04f' },
  { label: 'Marcação de assento', value: 22, color: 'var(--bz-primary-300)' },
  { label: 'Upgrade de cabine', value: 19, color: 'var(--bz-primary-400)' },
  { label: 'Sala VIP', value: 13, color: 'var(--bz-primary-500)' },
  { label: 'Vendas a bordo', value: 12, color: '#f08c73' },
]

export const ROUTE_REVENUE: RouteRow[] = [
  { code: 'GRU a LIS', city: 'Lisboa', value: 15.4, display: '15,4M', delta: 18 },
  { code: 'GRU a MIA', city: 'Miami', value: 12.9, display: '12,9M', delta: 9 },
  { code: 'GRU a JFK', city: 'Nova York', value: 11.8, display: '11,8M', delta: 6 },
  { code: 'REC a MAD', city: 'Madri', value: 9.9, display: '9,9M', delta: 24 },
  { code: 'GRU a SCL', city: 'Santiago', value: 8.4, display: '8,4M', delta: 15 },
  { code: 'GRU a EZE', city: 'Buenos Aires', value: 6.8, display: '6,8M', delta: -3 },
  { code: 'REC a LIS', city: 'Lisboa', value: 6.0, display: '6,0M', delta: 31 },
  { code: 'GRU a MAO', city: 'Manaus', value: 4.4, display: '4,4M', delta: 12 },
]

export const UNIT = [
  { label: 'Tarifa média', value: '1.920', delta: 4.7, data: [10, 11, 10.5, 12, 12.4, 13.5, 13.2, 15] },
  { label: 'Receita por assento-km', value: '0,412', delta: 3.1, data: [8, 8.4, 8.2, 9, 9.6, 9.4, 10.2, 11] },
  { label: 'Extras por passageiro', value: '248', delta: 8.2, data: [5, 5.2, 6, 5.8, 6.9, 7.6, 8.2, 9.4] },
]
