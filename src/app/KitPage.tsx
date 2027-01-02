import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, Bell, CalendarDays, Copy, CreditCard, Inbox, Lock, Mail, MoreHorizontal, Pencil, Plane, PlaneTakeoff, Search, Send, Ticket, Trash2, TrendingUp, UserRound, Users } from 'lucide-react'
import {
  FlowDiagram,
  FlowDiagram3D,
  type FlowLink,
  type FlowNode,
  HelpDrawer,
  HelpExample,
  HelpTerms,
  HelpTopics,
  type GlobePoint,
  type GlobeRoute,
  TimeZoneMap,
  TimeZonePicker,
  type TimeZoneMarker,
  StackedBarChart,
  stackColor,
  email,
  minLength,
  required,
  rules,
  useForm,
  ScrollHint,
  StickyBar,
  StickyBarExtra,
  useTheme,
  useScrolledPast,
  Accordion,
  Alert,
  AppShell,
  Combobox,
  CommandPalette,
  DateRangePicker,
  MultiCombobox,
  TimePicker,
  useConfirm,
  type DateRange,
  AreaChart,
  Avatar,
  AvatarGroup,
  Badge,
  BarChart,
  Barcode,
  Button,
  Calendar,
  Card,
  Checkbox,
  Chip,
  DatePicker,
  Delta,
  Divider,
  Donut,
  Drawer,
  EmptyState,
  Field,
  FileDrop,
  FlipCounter,
  Gauge,
  Globe,
  HeatGrid,
  IconButton,
  Input,
  Kbd,
  Legend,
  LineTabs,
  List,
  ListItem,
  Menu,
  Modal,
  NavTabs,
  NumberField,
  PageHeader,
  Pagination,
  Popover,
  ProgressBar,
  RadioGroup,
  Ring,
  RouteBars,
  SearchBar,
  SeatMap,
  SegmentBar,
  Segmented,
  Select,
  Sidebar,
  Skeleton,
  SkylineChart,
  Slider,
  Sparkline,
  Spinner,
  Stars,
  StatCard,
  Steps,
  Switch,
  Table,
  Textarea,
  ModeSwitch,
  ThemePicker,
  Timeline,
  Tooltip,
  useToast,
} from '../kit'
import { ACCESS_LABEL, ACTIVITY, AREA_LABEL, BOARDING, BOARDING_TICKS, FAQ, MEMBERS, STORAGE, USAGE, type Member } from './people'
import { Logo } from './Logo'
import { LiveSceneDemo } from './live/LiveScenes'
import * as kit from '../kit'
import { version } from '../../package.json'
import { LANG, LOCALE, changeLang, fig, tr } from './lang'

// counted from the kit itself, so the number does not get old with each version
const COMPONENTS = Object.entries(kit).filter(([name, value]) => /^[A-Z]/.test(name) && typeof value === 'function').length
import { AIRPORTS, ANCILLARY, FORECAST, FORECAST_COLS, MONTHS, REVENUE, ROUTES, ROUTE_REVENUE } from './data'

const COLORS: [string, string][] = [
  ['--bz-ink', tr('Ink', 'Tinta')],
  ['--bz-primary-900', tr('Primary 900', 'Principal 900')],
  ['--bz-primary-800', tr('Primary 800', 'Principal 800')],
  ['--bz-primary-700', tr('Primary 700', 'Principal 700')],
  ['--bz-primary-600', tr('Primary 600', 'Principal 600')],
  ['--bz-primary-500', tr('Primary 500', 'Principal 500')],
  ['--bz-primary-400', tr('Primary 400', 'Principal 400')],
  ['--bz-primary-300', tr('Primary 300', 'Principal 300')],
  ['--bz-primary-200', tr('Primary 200', 'Principal 200')],
  ['--bz-primary-100', tr('Primary 100', 'Principal 100')],
  ['--bz-coral', 'Coral'],
  ['--bz-coral-soft', tr('Light coral', 'Coral claro')],
  ['--bz-amber', tr('Amber', 'Âmbar')],
  ['--bz-amber-soft', tr('Light amber', 'Âmbar claro')],
  ['--bz-peach', tr('Peach', 'Pêssego')],
  ['--bz-digit', tr('Flip card', 'Placa')],
]

const TYPE: [string, number, number][] = [
  [tr('Page title', 'Título de página'), 36, 700],
  [tr('Card title', 'Título de cartão'), 17, 700],
  [tr('Main value', 'Valor em destaque'), 26, 800],
  [tr('Text', 'Texto'), 14, 500],
  [tr('Caption', 'Legenda'), 12, 600],
]

const SECTIONS = [
  { id: 'foundations', label: tr('Foundations', 'Fundamentos') },
  { id: 'actions', label: tr('Actions', 'Ações') },
  { id: 'numbers', label: tr('Numbers', 'Números') },
  { id: 'charts', label: tr('Charts', 'Gráficos') },
  { id: 'forms', label: tr('Forms', 'Formulários') },
  { id: 'windows', label: tr('Windows', 'Janelas') },
  { id: 'structure', label: tr('Structure', 'Estrutura') },
  { id: 'data', label: tr('Data', 'Dados') },
  { id: 'travel', label: tr('Travel', 'Viagem') },
] as const
type SectionId = (typeof SECTIONS)[number]['id']

/** Bar at the top of the kit page: shows the current section and jumps between them. */
function KitBar({ show }: { show: boolean }) {
  const [section, setSection] = useState<SectionId>('foundations')
  useEffect(() => {
    const onScroll = () => {
      let now: SectionId = 'foundations'
      for (const s of SECTIONS) if ((document.getElementById(`kit-${s.id}`)?.getBoundingClientRect().top ?? Infinity) < 120) now = s.id
      setSection(now)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const jump = (id: SectionId) => {
    const el = document.getElementById(`kit-${id}`)
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 84, behavior: 'smooth' })
  }
  return (
    <StickyBar
      show={show}
      label={tr('UX Kit sections', 'Seções do UX Kit')}
      home={
        <a href="#/flights" aria-label={tr('Back to Flights', 'Voltar para Voos')}>
          <Logo />
        </a>
      }
      lead={
        <>
          <b>Brisa UX Kit</b>
          <small className="bz-sticky__facts">
            <span>
              <b>{COMPONENTS}</b> {tr('components', 'componentes')}
            </span>
          </small>
        </>
      }
      actions={
        <span className="kit-wide-only">
          <ModeSwitch />
        </span>
      }
    >
      <LineTabs items={SECTIONS.map((s) => ({ id: s.id, label: s.label }))} value={section} onChange={jump} />
    </StickyBar>
  )
}

const CHANNELS = [{ name: tr('Website', 'Site') }, { name: tr('App', 'Aplicativo') }, { name: tr('Agencies', 'Agências') }]
const SALES = [
  { label: 'Jun', values: [14, 9, 8] },
  { label: 'Jul', values: [17, 12, 9] },
  { label: tr('Aug', 'Ago'), values: [15, 12, 8] },
  { label: tr('Sep', 'Set'), values: [19, 16, 9] },
  { label: tr('Oct', 'Out'), values: [22, 19, 11] },
  { label: 'Nov', values: [25, 24, 12] },
]

/** useForm example: the errors show when leaving the field or on a submit. */
function FormDemo() {
  const toast = useToast()
  const form = useForm({
    initial: { name: '', mail: '', area: null as string | null },
    rules: { name: rules(required(), minLength(3)), mail: rules(required(), email()), area: required(tr('Choose the area', 'Escolha a área')) },
    onSubmit: async (v) => {
      await new Promise((done) => setTimeout(done, 700))
      toast({ title: tr('Invite sent', 'Convite enviado'), text: tr(`${v.name} will get the e-mail soon.`, `${v.name} recebe o e-mail em instantes.`) })
      form.reset()
    },
  })
  return (
    <form className="form" onSubmit={form.submit} noValidate>
      <Input label={tr('Name', 'Nome')} placeholder={tr('First and last name', 'Nome e sobrenome')} {...form.field('name')} />
      <Input label="E-mail" placeholder={tr('name@company.com', 'nome@empresa.com')} icon={<Mail size={17} />} {...form.field('mail')} />
      <Select
        label={tr('Area', 'Área')}
        placeholder={tr('Choose the area', 'Escolha a área')}
        options={[
          { value: 'ops', label: tr('Operations', 'Operações') },
          { value: 'rec', label: tr('Revenue', 'Receita') },
          { value: 'atd', label: tr('Customer service', 'Atendimento') },
        ]}
        {...form.bind('area')}
      />
      <div className="form__actions">
        <Button variant="ghost" disabled={!form.dirty} onClick={() => form.reset()}>
          {tr('Clear', 'Limpar')}
        </Button>
        <Button type="submit" variant="primary" loading={form.submitting} icon={<Send size={16} />}>
          {tr('Send invite', 'Enviar convite')}
        </Button>
      </div>
    </form>
  )
}

const HORIZON_POINTS: GlobePoint[] = [
  { id: 'GRU', label: 'São Paulo', lat: -23.43, lon: -46.47, kind: 'hub' },
  { id: 'REC', label: 'Recife', lat: -8.13, lon: -34.92 },
  { id: 'MAO', label: 'Manaus', lat: -3.04, lon: -60.05 },
  { id: 'BOG', label: tr('Bogota', 'Bogotá'), lat: 4.7, lon: -74.15, labelSide: 'left' },
  { id: 'LIM', label: 'Lima', lat: -12.02, lon: -77.11, labelSide: 'left' },
  { id: 'SCL', label: 'Santiago', lat: -33.39, lon: -70.79, labelSide: 'left' },
]
const HORIZON_ROUTES: GlobeRoute[] = HORIZON_POINTS.slice(1).map((p) => ({ from: p.id, to: 'GRU' }))

// Offices with only the place: the kit finds the time zone of each one.
const ZONE_PLACES: TimeZoneMarker[] = [
  { id: 'cwb', label: tr('Curitiba office', 'Filial Curitiba'), lat: -25.43, lon: -49.27 },
  { id: 'mao', label: tr('Manaus office', 'Filial Manaus'), lat: -3.1, lon: -60.02 },
  { id: 'lis', label: tr('Lisbon office', 'Escritório Lisboa'), lat: 38.72, lon: -9.14 },
  { id: 'yyz', label: tr('Toronto client', 'Cliente Toronto'), lat: 43.65, lon: -79.38, tone: 'warn' },
]

const ZONE_MARKERS: TimeZoneMarker[] = [
  { id: 'gru', zone: 'America/Sao_Paulo', label: 'São Paulo' },
  { id: 'lis', zone: 'Europe/Lisbon', label: tr('Lisbon', 'Lisboa') },
  { id: 'mia', zone: 'America/New_York', label: 'Miami' },
  { id: 'jfk', zone: 'America/New_York', label: tr('New York', 'Nova York') },
  { id: 'del', zone: 'Asia/Calcutta', label: tr('Delhi', 'Délhi') },
  { id: 'nrt', zone: 'Asia/Tokyo', label: tr('Tokyo', 'Tóquio'), tone: 'warn' },
]

function Demo({ name, code, wide, dark, col, children }: { name: string; code: string; wide?: boolean; dark?: boolean; col?: boolean; children: ReactNode }) {
  return (
    <Card className={wide ? 'kit-demo kit-demo--wide' : 'kit-demo'} variant={dark ? 'dark' : 'glass'}>
      <div className="kit-demo__head">
        <b>{name}</b>
        <code>{code}</code>
      </div>
      <div className={col ? 'kit-demo__body--col' : 'kit-demo__body'}>{children}</div>
    </Card>
  )
}

const FLOW_SOURCES = [
  { id: 'web', title: tr('Website', 'Site'), text: tr('Bookings, production', 'Reservas, produção'), rate: 12, urgent: true, waiting: 340 },
  { id: 'app', title: tr('App', 'Aplicativo'), text: tr('Bookings, production', 'Reservas, produção'), rate: 8, urgent: false, waiting: 1280 },
  { id: 'agencies', title: tr('Agencies', 'Agências'), text: tr('Portal, production', 'Portal, produção'), rate: 5, urgent: false, waiting: 96 },
  { id: 'partners', title: tr('Partners', 'Parceiros'), text: tr('API, production', 'API, produção'), rate: 0, urgent: true, waiting: 4 },
  { id: 'counter', title: tr('Counter', 'Balcão'), text: tr('Airports', 'Aeroportos'), rate: 3, urgent: false, waiting: 52 },
  { id: 'kiosk', title: tr('Kiosks', 'Totens'), text: tr('Airports', 'Aeroportos'), rate: 0, urgent: false, waiting: 0 },
  { id: 'central', title: tr('Call center', 'Central'), text: tr('Customer service', 'Atendimento'), rate: 2, urgent: false, waiting: 18 },
  { id: 'corporate', title: tr('Corporate', 'Corporativo'), text: tr('Company accounts', 'Contas de empresa'), rate: 6, urgent: false, waiting: 210 },
  { id: 'metasearch', title: tr('Metasearch', 'Metabusca'), text: tr('Bookings, production', 'Reservas, produção'), rate: 4, urgent: false, waiting: 75 },
  { id: 'boarding', title: tr('Boarding', 'Embarque'), text: tr('Airports', 'Aeroportos'), rate: 7, urgent: true, waiting: 130 },
  { id: 'baggage', title: tr('Baggage', 'Bagagem'), text: tr('Airports', 'Aeroportos'), rate: 2, urgent: false, waiting: 44 },
  { id: 'chat', title: 'Chat', text: tr('Customer service', 'Atendimento'), rate: 3, urgent: false, waiting: 61 },
  { id: 'whats', title: 'WhatsApp', text: tr('Customer service', 'Atendimento'), rate: 5, urgent: false, waiting: 220 },
  { id: 'ombudsman', title: tr('Ombudsman', 'Ouvidoria'), text: tr('Customer service', 'Atendimento'), rate: 0, urgent: false, waiting: 0 },
  { id: 'finance', title: tr('Finance', 'Financeiro'), text: tr('Internal', 'Interno'), rate: 2, urgent: false, waiting: 35 },
  { id: 'loyalty', title: tr('Loyalty', 'Fidelidade'), text: tr('Internal', 'Interno'), rate: 4, urgent: false, waiting: 410 },
  { id: 'marketing', title: 'Marketing', text: tr('Internal', 'Interno'), rate: 9, urgent: false, waiting: 2900 },
  { id: 'crew', title: tr('Crew', 'Tripulação'), text: tr('Internal', 'Interno'), rate: 1, urgent: true, waiting: 3 },
  { id: 'maintenance', title: tr('Maintenance', 'Manutenção'), text: tr('Internal', 'Interno'), rate: 0, urgent: false, waiting: 0 },
  { id: 'lounge', title: tr('VIP lounge', 'Sala VIP'), text: tr('Airports', 'Aeroportos'), rate: 1, urgent: false, waiting: 6 },
]

/** The ScrollHint in a box that scrolls, with a button to see the balloon come in again. */
function ScrollHintDemo() {
  const box = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLParagraphElement>(null)
  const [run, setRun] = useState(0)
  return (
    <div className="kit-fill">
      <div ref={box} style={{ height: 180, overflow: 'auto', borderRadius: 16, border: '1px solid var(--bz-line)', padding: 16 }}>
        <p>{tr('The balloon shows at the bottom right corner of the window, one second after the click.', 'O balão aparece no canto de baixo da janela, à direita, um segundo depois do clique.')}</p>
        <p>{tr('Scroll this box: it goes up with it and fades.', 'Role esta caixa: ele sobe junto e some.')}</p>
        <div style={{ height: 360 }} />
        <p ref={end}>{tr('This is the part that was below the fold.', 'Esta é a parte que estava abaixo da dobra.')}</p>
      </div>
      <Button
        variant="soft"
        style={{ marginTop: 12 }}
        onClick={() => {
          if (box.current) box.current.scrollTop = 0
          setRun((n) => n + 1)
        }}
      >
        {tr('Show the balloon', 'Mostrar o balão')}
      </Button>
      {run > 0 && <ScrollHint key={run} target={end} container={box} label={tr('There is more below', 'Tem mais embaixo')} icon={<ArrowDown size={22} />} delay={1000} />}
    </div>
  )
}

/** The FlowDiagram with data that changes: you can hold the batch and add or remove sources. With `three`, it is the 3D version. */
function FlowDemo({ three }: { three?: boolean }) {
  const toast = useToast()
  const [held, setHeld] = useState(false)
  const [count, setCount] = useState(5)
  const sources = FLOW_SOURCES.slice(0, count)
  const sent = held ? 41800 : 31200
  const nodes: FlowNode[] = [
    ...sources.map((s) => ({
      id: s.id,
      column: 0,
      title: s.title,
      text: s.text,
      value: s.rate > 0 ? (held ? tr('stopped', 'parado') : `${s.rate}/s`) : s.urgent ? tr('urgent', 'urgente') : tr('nothing sent', 'sem envio'),
      caption: tr(`${s.waiting.toLocaleString(LOCALE)} in the queue`, `${s.waiting.toLocaleString(LOCALE)} na fila`),
      idle: s.rate === 0 && !s.urgent,
    })),
    { id: 'control', column: 1, kind: 'hub', title: tr('Control', 'Controle'), text: tr(`${sources.length} sources`, `${sources.length} origens`), active: true },
    { id: 'queue', column: 2, kind: 'queue', title: tr('Sending queue', 'Fila de envio'), value: held ? fig('9,420') : fig('1,790'), queue: { value: held ? 9420 : 1790, max: 10000 }, tone: held ? 'bad' : 'default', badge: held ? tr('Batch stopped', 'Lote parado') : undefined },
    { id: 'audit', column: 2, kind: 'dot', title: tr('Audit', 'Auditoria') },
    { id: 'delivery', column: 3, kind: 'meter', title: tr('E-mail service', 'Serviço de e-mail'), text: tr('14 per second', '14 por segundo'), value: sent.toLocaleString(LOCALE), caption: tr('of 50,000 in 24 hours', 'de 50.000 em 24 horas'), meter: { value: sent, max: 50000, markAt: 0.8 }, tone: held ? 'bad' : 'default' },
  ]
  const links: FlowLink[] = [
    ...sources.filter((s) => s.rate > 0).map((s) => ({ from: s.id, to: 'control', rate: s.rate, held })),
    ...sources.filter((s) => s.rate === 0).map((s) => ({ from: s.id, to: 'control', tone: s.urgent ? ('coral' as const) : ('neutral' as const), rate: s.urgent ? 1 : 0 })),
    { from: 'control', to: 'queue', rate: 20, held },
    { from: 'control', to: 'audit', tone: 'neutral', rate: 1 },
    { from: 'queue', to: 'delivery', tone: 'coral', rate: 4, weight: 5, label: tr('Urgent, 2/s reserved', 'Urgente, 2/s reservados') },
    { from: 'queue', to: 'delivery', rate: 14, weight: 11, held, label: held ? tr('Batch stopped', 'Lote parado') : tr('Batch, 12/s', 'Lote, 12/s') },
  ]
  return (
    <>
      {three ? (
        <FlowDiagram3D
          nodes={nodes}
          links={links}
          height={460}
          aria-label={tr('E-mail from the sources to the service, in 3D', 'Envio de e-mail das origens até o serviço, em 3D')}
          renderDetail={(n) => (
            <div style={{ display: 'grid', gap: 10 }}>
              <small style={{ color: 'var(--bz-muted)' }}>{n.text}</small>
              <strong style={{ fontSize: 20 }}>{n.title}</strong>
              {n.value && <span style={{ fontSize: 30, fontWeight: 800 }}>{n.value}</span>}
              {n.caption && <span style={{ color: 'var(--bz-ink-2)' }}>{n.caption}</span>}
              <div>
                <Button size="sm" variant="soft" onClick={() => toast({ title: n.title, text: tr('The action of the app goes here', 'Aqui vai a ação do app'), tone: 'info' })}>
                  {tr('Open', 'Abrir')}
                </Button>
              </div>
            </div>
          )}
        />
      ) : (
        <FlowDiagram nodes={nodes} links={links} height={420} aria-label={tr('E-mail from the sources to the service', 'Envio de e-mail das origens até o serviço')} onNodeClick={(n) => toast({ title: n.title, text: n.text, tone: 'info' })} />
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button size="sm" variant="soft" onClick={() => setHeld((h) => !h)}>
          {held ? tr('Release the batch', 'Soltar o lote') : tr('Hold the batch', 'Segurar o lote')}
        </Button>
        <Button size="sm" variant="outline" disabled={count >= FLOW_SOURCES.length} onClick={() => setCount((c) => c + 1)}>
          {tr('One more source', 'Mais uma origem')}
        </Button>
        <Button size="sm" variant="outline" disabled={count <= 1} onClick={() => setCount((c) => c - 1)}>
          {tr('One less', 'Menos uma')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setCount((c) => (c === FLOW_SOURCES.length ? 5 : FLOW_SOURCES.length))}>
          {count === FLOW_SOURCES.length ? tr('Only 5 sources', 'Só 5 origens') : tr(`All ${FLOW_SOURCES.length}`, `Todas as ${FLOW_SOURCES.length}`)}
        </Button>
      </div>
    </>
  )
}

export function KitPage() {
  const [tab, setTab] = useState<'a' | 'b' | 'c'>('a')
  const [seg, setSeg] = useState<'x' | 'y' | 'z'>('x')
  const toast = useToast()
  const [text, setText] = useState('')
  const [city, setCity] = useState<'gru' | 'rec' | 'lis' | null>('gru')
  const [zone, setZone] = useState('America/Sao_Paulo')
  const [office, setOffice] = useState<{ zone: string; place?: string }>({ zone: 'America/Sao_Paulo' })
  const [date, setDate] = useState<Date | null>(null)
  const [day, setDay] = useState<Date | null>(() => new Date())
  const [checks, setChecks] = useState({ a: true, b: false })
  const [radio, setRadio] = useState<'a' | 'b' | 'c'>('b')
  const [on, setOn] = useState(true)
  const [range, setRange] = useState(40)
  const [qty, setQty] = useState(2)
  const [chips, setChips] = useState([tr('Beach', 'Praia'), tr('Mountains', 'Serra'), tr('City', 'Cidade')])
  const [chip, setChip] = useState(tr('Beach', 'Praia'))
  const [modal, setModal] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [side, setSide] = useState<'a' | 'b' | 'c' | 'd'>('a')
  const [ltab, setLtab] = useState<'a' | 'b' | 'c'>('a')
  const [page, setPage] = useState(3)
  const [step, setStep] = useState(1)
  const [picked, setPicked] = useState<string[]>(['m2'])
  const { ref: heroEnd, past } = useScrolledPast()
  const charts = useRef<HTMLHeadingElement>(null)
  const confirm = useConfirm()
  const [full, setFull] = useState(false)
  const [theme] = useTheme()
  const [person, setPerson] = useState<string | null>(null)
  const [bases, setBases] = useState<string[]>(['GRU', 'LIS'])
  const [period, setPeriod] = useState<DateRange>({ from: null, to: null })
  const [time, setTime] = useState<string | null>('14:30')
  const [cmd, setCmd] = useState(false)
  const [shell, setShell] = useState<'home' | 'flights' | 'bookings' | 'team' | 'inbox' | 'settings'>('home')
  const [phone, setPhone] = useState<'pc' | 'phone'>('pc')
  const [shellNav, setShellNav] = useState<'top' | 'side'>('top')
  const [shellNotch, setShellNotch] = useState<'plain' | 'notch'>('plain')

  return (
    <div className="kit">
      <section className="app-hero">
        <div>
          <p className="app-hero__date">{tr('Brisa UX Kit, version', 'Brisa UX Kit, versão')} {version}</p>
          <h1>{tr('Everything that builds the Rota screens', 'Tudo que monta as telas do Rota')}</h1>
          <p className="app-hero__sub">
            {tr('Tokens in', 'Tokens em')} <code>src/kit/tokens.css</code>{tr(', styles in', ', estilos em')} <code>src/kit/kit.css</code> {tr('and React components in', 'e componentes React em')} <code>src/kit</code>.
          </p>
        </div>
        <div className="app-hero__counters">
          <FlipCounter label={tr('Components', 'Componentes')} value={String(COMPONENTS)} caption={tr('ready to use', 'prontos para usar')} />
          <FlipCounter label="Tokens" value="73" caption={tr('colors, radius, shadows', 'cores, raios, sombras')} />
        </div>
      </section>

      <div ref={heroEnd} className="bz-sticky__mark" aria-hidden />
      <KitBar show={past} />
      <ScrollHint target={charts} label={tr('Charts further down', 'Gráficos mais abaixo')} icon={<TrendingUp size={22} />} />
      <StickyBarExtra>
        <small>{tr('Theme', 'Tema')}</small>
        <b style={{ textTransform: 'capitalize' }}>{theme}</b>
      </StickyBarExtra>

      <h2 className="kit-h" id="kit-foundations">{tr('Foundations', 'Fundamentos')}</h2>
      <div className="kit-grid">
        <Card title={tr('Colors', 'Cores')} subtitle={tr('CSS variables, change them in tokens.css', 'Variáveis CSS, mude em tokens.css')} className="kit-demo--wide">
          <div className="kit-colors">
            {COLORS.map(([v, n]) => (
              <div key={v}>
                <i style={{ background: `var(${v})` }} />
                <b>{n}</b>
                <code>{v}</code>
              </div>
            ))}
          </div>
        </Card>
        <Card title={tr('Themes', 'Temas')} subtitle={tr('ThemePicker changes the palette and ModeSwitch changes between light and dark', 'ThemePicker troca a paleta e ModeSwitch troca entre claro e escuro')} className="kit-demo--wide">
          <ThemePicker />
          <div className="theme-mode">
            <div>
              <b>{tr('Mode', 'Modo')}</b>
              <small>{tr('In System, it follows the device', 'No automático, segue o sistema do aparelho')}</small>
            </div>
            <ModeSwitch />
          </div>
          <div className="theme-mode">
            <div>
              <b>{tr('Language', 'Idioma')}</b>
              <small>{tr('setLocale changes the texts that the kit writes by itself, like dates and close buttons', 'setLocale troca os textos que o kit escreve sozinho, como datas e botões de fechar')}</small>
            </div>
            <Segmented
              items={[
                { id: 'en', label: 'English' },
                { id: 'pt', label: 'Português' },
              ]}
              value={LANG}
              onChange={changeLang}
            />
          </div>
        </Card>
      </div>
      <div className="kit-grid kit-grid--3">
        <Card title={tr('Typography', 'Tipografia')} subtitle={tr('Urbanist, variable from 100 to 900', 'Urbanist, variável de 100 a 900')}>
          <div className="kit-type">
            {TYPE.map(([n, s, w]) => (
              <div key={n}>
                <span style={{ fontSize: s, fontWeight: w }}>{n}</span>
                <code>
                  {s}px / {w}
                </code>
              </div>
            ))}
          </div>
        </Card>
        <Card title={tr('Radius and shadow', 'Raio e sombra')} subtitle={tr('Very round corners and a soft shadow', 'Cantos bem redondos e sombra esverdeada')}>
          <div className="kit-radius">
            {['sm', 'md', 'lg', 'xl'].map((r) => (
              <div key={r} style={{ borderRadius: `var(--bz-r-${r})` }}>
                {r}
              </div>
            ))}
          </div>
        </Card>
        <Card title={tr('Surfaces', 'Superfícies')} subtitle={tr('Light glass, dark card and glass over dark', 'Vidro claro, cartão escuro e vidro sobre escuro')}>
          <div className="kit-surfaces">
            <div className="bz-card">{tr('Glass', 'Vidro')}</div>
            <div className="bz-card bz-card--dark">
              {tr('Dark', 'Escuro')}
              <div className="bz-glass">{tr('Glass', 'Vidro')}</div>
            </div>
          </div>
        </Card>
      </div>

      <h2 className="kit-h" id="kit-actions">{tr('Actions and navigation', 'Ações e navegação')}</h2>
      <div className="kit-grid">
        <Demo name="Button" code="<Button variant size icon />">
          <Button icon={<Search size={16} />}>{tr('Search', 'Buscar')}</Button>
          <Button variant="primary" icon={<Send size={16} />}>
            {tr('Send', 'Enviar')}
          </Button>
          <Button variant="soft">{tr('Soft', 'Suave')}</Button>
          <Button variant="ghost">{tr('Ghost', 'Fantasma')}</Button>
          <Button variant="outline">{tr('Outline', 'Contorno')}</Button>
          <Button variant="danger">{tr('Danger', 'Perigo')}</Button>
          <Button variant="primary" loading>
            {tr('Saving', 'Salvando')}
          </Button>
          <Button size="sm">{tr('Small', 'Pequeno')}</Button>
          <IconButton dot aria-label={tr('Notifications', 'Avisos')}>
            <Bell size={18} />
          </IconButton>
        </Demo>
        <Demo name="NavTabs" code="<NavTabs items value onChange />">
          <NavTabs
            value={tab}
            onChange={setTab}
            items={[
              { id: 'a', label: tr('Flights', 'Voos'), icon: <Plane size={16} /> },
              { id: 'b', label: tr('Bookings', 'Reservas'), icon: <Ticket size={16} /> },
              { id: 'c', label: tr('Revenue', 'Receita'), icon: <TrendingUp size={16} /> },
            ]}
          />
        </Demo>
        <Demo name="Segmented" code="<Segmented items value onChange />">
          <Segmented
            value={seg}
            onChange={setSeg}
            items={[
              { id: 'x', label: tr('All', 'Todas'), count: 12 },
              { id: 'y', label: tr('Confirmed', 'Confirmadas'), count: 9 },
              { id: 'z', label: tr('Pending', 'Pendentes'), count: 2 },
            ]}
          />
        </Demo>
        <Demo name={tr('Badge and Delta', 'Badge e Delta')} code="<Badge tone dot /> <Delta value />">
          <Badge dot>{tr('On time', 'No horário')}</Badge>
          <Badge tone="coral" dot>
            {tr('Delayed', 'Atrasado')}
          </Badge>
          <Badge tone="amber">{tr('Pending', 'Pendente')}</Badge>
          <Badge tone="neutral">{tr('Economy', 'Econômica')}</Badge>
          <Badge tone="dark">{tr('Business', 'Executiva')}</Badge>
          <Badge tone="solid-coral" dot>
            {tr('Almost full', 'Quase cheio')}
          </Badge>
          <Delta value={12.4} />
          <Delta value={-3} />
        </Demo>
        <Demo name={tr('SearchBar and Field', 'SearchBar e Field')} code="<SearchBar><Field /></SearchBar>" wide>
          <div style={{ width: '100%' }}>
            <SearchBar count={tr('13 flights', '13 voos')} action={<Button icon={<Search size={17} />}>{tr('Search', 'Buscar')}</Button>}>
              <Field icon={<PlaneTakeoff size={19} />} label={tr('From', 'De')} value={tr('Any base', 'Qualquer base')} chevron />
              <Field icon={<CalendarDays size={19} />} label={tr('Dates', 'Datas')} value={tr('Nov 28 to Dec 4', '28 nov a 4 dez')} />
            </SearchBar>
          </div>
        </Demo>
      </div>

      <h2 className="kit-h" id="kit-numbers">{tr('Numbers and progress', 'Números e progresso')}</h2>
      <div className="kit-grid">
        <Demo name="FlipCounter" code="<FlipCounter label value caption />">
          <FlipCounter label={tr('On time', 'Pontualidade')} value={fig('93.6%')} caption={fig('+1.8 pt')} />
          <FlipCounter label={tr('Revenue', 'Receita')} value={fig('84.2M')} caption={tr('R$ this month', 'R$ no mês')} />
        </Demo>
        <Demo name={tr('ProgressBar and SegmentBar', 'ProgressBar e SegmentBar')} code="<ProgressBar value /> <SegmentBar value alert />">
          <div className="kit-col">
            <ProgressBar value={78} />
            <ProgressBar value={56} tone="amber" />
            <SegmentBar value={72} />
            <SegmentBar value={92} alert />
          </div>
        </Demo>
        <Demo name="Ring" code="<Ring value label />" dark>
          <Ring value={86.4} label={tr('network', 'malha')} />
          <div className="kit-col" style={{ maxWidth: 160 }}>
            <ProgressBar value={78} tone="amber" />
            <ProgressBar value={84} tone="mint" />
            <ProgressBar value={89} tone="white" />
          </div>
        </Demo>
        <Demo name={tr('Avatar, Stars and Legend', 'Avatar, Stars e Legend')} code="<Avatar name /> <Stars value />">
          <Avatar name="Lia Monteiro" size={44} />
          <Avatar name="Nuno Barreto" size={44} />
          <Avatar name="Isabel Costa" size={44} />
          <Stars value={4} size={16} />
          <Legend color="var(--bz-primary-text)" label={tr('This year', 'Este ano')} line="solid" />
          <Legend color="#9db0b3" label={tr('Last year', 'Ano passado')} line="dashed" />
        </Demo>
      </div>

      <h2 ref={charts} className="kit-h" id="kit-charts">{tr('Charts', 'Gráficos')}</h2>
      <div className="kit-grid">
        <Demo name="AreaChart" code="<AreaChart series labels max forecastFrom />" wide>
          <div style={{ width: '100%' }}>
            <AreaChart
              height={200}
              labels={MONTHS}
              max={120}
              format={(v) => `${v}M`}
              forecastFrom={10}
              forecastLabel={tr('Forecast', 'Previsão')}
              series={[
                { id: 'a', name: tr('Last year', 'Ano passado'), data: REVENUE.last, variant: 'dashed' },
                { id: 'b', name: tr('Forecast', 'Previsão'), data: REVENUE.forecast, variant: 'forecast', endDot: true },
                { id: 'c', name: tr('This year', 'Este ano'), data: REVENUE.year, area: true, dots: true },
              ]}
            />
          </div>
        </Demo>
        <Demo name="SkylineChart" code="<SkylineChart data now nowLabel ticks callout />" wide>
          <div className="kit-fill">
            <SkylineChart
              data={BOARDING}
              now={22.1}
              nowLabel={tr('NOW 11:02', 'AGORA 11:02')}
              ticks={BOARDING_TICKS}
              callout={{ index: 19, label: tr('09:40 · 3.1× slower', '09:40 · 3,1× mais lento') }}
              format={(v) => tr(`${v} min of boarding`, `${v} min de embarque`)}
            />
          </div>
        </Demo>
        <Demo name="Gauge" code="<Gauge slices label value />" dark>
          <Gauge slices={ANCILLARY} label="Total" value={fig('R$ 13.1M')} />
        </Demo>
        <Demo name="Sparkline" code="<Sparkline data />">
          <Sparkline data={[5, 6, 5.5, 7, 7.4, 8.6, 8.2, 10]} width={140} height={48} />
          <Sparkline data={[9, 8, 8.5, 7, 7.6, 6.4, 7, 6]} width={140} height={48} />
        </Demo>
        <Demo name="RouteBars" code="<RouteBars rows max />" wide>
          <div style={{ width: '100%' }}>
            <RouteBars rows={ROUTE_REVENUE.slice(0, 4)} max={16} />
          </div>
        </Demo>
        <Demo name="HeatGrid" code="<HeatGrid cols rows />" wide>
          <div style={{ width: '100%' }}>
            <HeatGrid cols={FORECAST_COLS} rows={FORECAST.slice(0, 3)} />
          </div>
        </Demo>
        <Demo name="FlowDiagram" code="<FlowDiagram nodes links onNodeClick />" wide col>
          <FlowDemo />
        </Demo>
        <Demo name="FlowDiagram3D" code="<FlowDiagram3D nodes links renderDetail />" wide col>
          <FlowDemo three />
        </Demo>
        <Demo name="LiveScene" code="<LiveScene load state label options />" wide col>
          <LiveSceneDemo />
        </Demo>
      </div>

      <h2 className="kit-h" id="kit-forms">{tr('Forms', 'Formulários')}</h2>
      <div className="kit-grid">
        <Demo name={tr('Input and Textarea', 'Input e Textarea')} code="<Input label hint error icon />" col>
          <Input label="E-mail" icon={<Mail size={16} />} placeholder={tr('name@company.com', 'nome@empresa.com')} value={text} onChange={(e) => setText(e.target.value)} hint={tr('Used to sign in', 'Usado para entrar')} />
          <Input label={tr('Password', 'Senha')} type="password" icon={<Lock size={16} />} defaultValue="1234" error={tr('The password has at least 6 characters', 'A senha tem pelo menos 6 letras')} />
          <Input label={tr('Employee ID', 'Matrícula')} value="RT-00412" disabled readOnly />
          <Textarea label={tr('Note', 'Observação')} optional rows={2} placeholder={tr('Write here', 'Escreva aqui')} />
        </Demo>
        <Demo name={tr('Select and DatePicker', 'Select e DatePicker')} code="<Select options value onChange />" col>
          <Select
            label="Base"
            searchable
            value={city}
            onChange={setCity}
            options={[
              { value: 'gru', label: 'São Paulo', hint: 'GRU', icon: <Plane size={16} /> },
              { value: 'rec', label: 'Recife', hint: 'REC', icon: <Plane size={16} /> },
              { value: 'lis', label: tr('Lisbon', 'Lisboa'), hint: 'LIS', icon: <Plane size={16} /> },
            ]}
          />
          <DatePicker label={tr('Travel date', 'Data da viagem')} value={date} onChange={setDate} min={new Date()} />
          <NumberField label={tr('Passengers', 'Passageiros')} value={qty} onChange={setQty} min={1} max={9} />
        </Demo>
        <Demo name={tr('Checkbox, RadioGroup and Switch', 'Checkbox, RadioGroup e Switch')} code="<Checkbox /> <RadioGroup /> <Switch />" col>
          <Checkbox label={tr('Checked baggage', 'Bagagem despachada')} hint={tr('Up to 23 kg', 'Até 23 kg')} checked={checks.a} onChange={(v) => setChecks((c) => ({ ...c, a: v }))} />
          <Checkbox label={tr('Travel insurance', 'Seguro viagem')} checked={checks.b} onChange={(v) => setChecks((c) => ({ ...c, b: v }))} />
          <Divider />
          <RadioGroup
            label={tr('Cabin', 'Cabine')}
            variant="cards"
            value={radio}
            onChange={setRadio}
            options={[
              { value: 'a', label: tr('Economy', 'Econômica'), hint: tr('Lower price', 'Mais em conta') },
              { value: 'b', label: tr('Comfort', 'Conforto'), hint: tr('More space', 'Mais espaço') },
              { value: 'c', label: tr('Business', 'Executiva'), hint: tr('Lie flat seat', 'Poltrona cama') },
            ]}
          />
          <Divider />
          <Switch label={tr('Notify by e-mail', 'Avisar por e-mail')} hint={tr('One notification for each flight change', 'Um aviso a cada mudança de voo')} checked={on} onChange={setOn} />
        </Demo>
        <Demo name={tr('Slider, Chip and FileDrop', 'Slider, Chip e FileDrop')} code="<Slider /> <Chip /> <FileDrop />" col>
          <Slider label={tr('Maximum price', 'Preço máximo')} value={range} onChange={setRange} min={10} max={100} step={5} format={(v) => `R$ ${v}0`} />
          <div className="chips">
            {chips.map((c) => (
              <Chip key={c} selected={c === chip} onClick={() => setChip(c)} onRemove={() => setChips((l) => l.filter((x) => x !== c))}>
                {c}
              </Chip>
            ))}
            {chips.length < 3 && (
              <Button size="sm" variant="ghost" onClick={() => setChips([tr('Beach', 'Praia'), tr('Mountains', 'Serra'), tr('City', 'Cidade')])}>
                {tr('Bring back', 'Repor')}
              </Button>
            )}
          </div>
          <FileDrop hint={tr('PDF up to 5 MB', 'PDF até 5 MB')} accept=".pdf" onFiles={(f) => toast({ title: tr('File received', 'Arquivo recebido'), text: f[0].name })} />
        </Demo>
        <Demo name="useForm" code="const form = useForm({ initial, rules, onSubmit })" col>
          <FormDemo />
        </Demo>
        <Demo name={tr('Combobox and MultiCombobox', 'Combobox e MultiCombobox')} code="<Combobox options value onChange />" col>
          <Combobox
            label={tr('Owner', 'Responsável')}
            hint={tr('Type to search 23 people', 'Digite para buscar entre 23 pessoas')}
            placeholder={tr('Search person', 'Buscar pessoa')}
            icon={<UserRound size={17} />}
            options={MEMBERS.map((p) => ({ value: p.id, label: p.name, hint: `${AREA_LABEL[p.area]}, ${p.base}` }))}
            value={person}
            onChange={setPerson}
          />
          <MultiCombobox
            label="Bases"
            placeholder={tr('Search airport', 'Buscar aeroporto')}
            options={AIRPORTS.map((a) => ({ value: a.id, label: a.id }))}
            value={bases}
            onChange={setBases}
          />
        </Demo>
        <Demo name={tr('DateRangePicker and TimePicker', 'DateRangePicker e TimePicker')} code="<DateRangePicker value onChange />" col>
          <DateRangePicker label={tr('Period', 'Período')} value={period} onChange={setPeriod} />
          <TimePicker label={tr('Departure time', 'Horário de partida')} value={time} onChange={setTime} />
        </Demo>
      </div>

      <h2 className="kit-h" id="kit-windows">{tr('Windows, menus and notices', 'Janelas, menus e avisos')}</h2>
      <div className="kit-grid">
        <Demo name={tr('Modal and Drawer', 'Modal e Drawer')} code="<Modal open onClose title footer />">
          <Button onClick={() => setModal(true)}>{tr('Open modal', 'Abrir janela')}</Button>
          <Button variant="outline" onClick={() => setFull(true)}>
            {tr('Full modal', 'Janela cheia')}
          </Button>
          <Modal open={full} onClose={() => setFull(false)} size="full" title={tr('Report of the month', 'Relatório do mês')} subtitle={tr('Modal with size full: it takes almost the whole window and the body scrolls inside', 'Modal com size full: ocupa quase a janela toda e o corpo rola por dentro')} footer={<Button onClick={() => setFull(false)}>{tr('Close', 'Fechar')}</Button>}>
            <div className="kit-fullmodal">
              {USAGE.map((u) => (
                <StatCard key={u.label} label={u.label} value={u.value} caption={tr('bookings, in thousands', 'reservas, em milhares')} />
              ))}
            </div>
          </Modal>
          <Button variant="soft" onClick={() => setDrawer(true)}>
            {tr('Open drawer', 'Abrir gaveta')}
          </Button>
        </Demo>
        <Demo name={tr('Menu, Popover and Tooltip', 'Menu, Popover e Tooltip')} code="<Menu trigger items />">
          <Menu
            placement="bottom-start"
            trigger={
              <Button variant="outline" icon={<MoreHorizontal size={16} />}>
                {tr('Actions', 'Ações')}
              </Button>
            }
            items={[
              { id: 'e', label: tr('Edit', 'Editar'), icon: <Pencil size={16} /> },
              { id: 'c', label: tr('Duplicate', 'Duplicar'), icon: <Copy size={16} />, hint: '⌘D' },
              { id: 'd', label: tr('Delete', 'Apagar'), icon: <Trash2 size={16} />, danger: true, divider: true },
            ]}
          />
          <Popover placement="bottom" width={250} trigger={<Button variant="soft">Popover</Button>}>
            {(close) => (
              <div className="kit-col">
                <b>{tr('Share dashboard', 'Compartilhar painel')}</b>
                <small>{tr('Anyone with the link sees the numbers of today.', 'Quem tiver o link vê os números de hoje.')}</small>
                <Button size="sm" onClick={close}>
                  {tr('Copy link', 'Copiar link')}
                </Button>
              </div>
            )}
          </Popover>
          <Tooltip label={tr('Short tip about the button', 'Dica curta sobre o botão')}>
            <IconButton aria-label={tr('Notifications', 'Avisos')}>
              <Bell size={18} />
            </IconButton>
          </Tooltip>
        </Demo>
        <Demo name="Toast" code="const toast = useToast()">
          <Button size="sm" variant="soft" onClick={() => toast({ title: tr('Booking saved', 'Reserva salva'), text: tr('K7Q2MX, GRU to LIS', 'K7Q2MX, GRU para LIS') })}>
            {tr('Success', 'Sucesso')}
          </Button>
          <Button size="sm" variant="soft" onClick={() => toast({ title: tr('Flight delayed', 'Voo atrasado'), text: tr('RT 317 leaves at 14:20', 'RT 317 sai às 14:20'), tone: 'warning' })}>
            {tr('Warning', 'Atenção')}
          </Button>
          <Button size="sm" variant="soft" onClick={() => toast({ title: tr('Could not save', 'Não deu para salvar'), text: tr('Try again in a moment', 'Tente de novo em instantes'), tone: 'error' })}>
            {tr('Error', 'Erro')}
          </Button>
          <Button size="sm" variant="soft" onClick={() => toast({ title: tr('Row deleted', 'Linha apagada'), tone: 'info', action: { label: tr('Undo', 'Desfazer'), onClick: () => {} } })}>
            {tr('With action', 'Com ação')}
          </Button>
        </Demo>
        <Demo name={tr('Confirm and command palette', 'Confirmação e paleta de comandos')} code="const confirm = useConfirm()">
          <Button
            variant="outline"
            icon={<Trash2 size={16} />}
            onClick={async () => {
              const ok = await confirm({ title: tr('Delete the booking K7Q2MX?', 'Excluir a reserva K7Q2MX?'), text: tr('The booking leaves the list and the seat is free again.', 'A reserva some da lista e o assento volta a ficar livre.'), confirmLabel: tr('Delete', 'Excluir'), danger: true })
              toast(ok ? { title: tr('Booking deleted', 'Reserva excluída') } : { title: tr('Nothing was deleted', 'Nada foi excluído'), tone: 'info' })
            }}
          >
            {tr('Delete booking', 'Excluir reserva')}
          </Button>
          <Button variant="soft" icon={<Search size={16} />} onClick={() => setCmd(true)}>
            {tr('Open palette', 'Abrir paleta')}
          </Button>
          <CommandPalette
            open={cmd}
            onClose={() => setCmd(false)}
            commands={[
              { id: 'a', label: tr('New booking', 'Nova reserva'), group: tr('Actions', 'Ações'), icon: <Ticket size={16} />, hint: 'N', onSelect: () => toast({ title: tr('New booking', 'Nova reserva') }) },
              { id: 'b', label: tr('Invite person', 'Convidar pessoa'), group: tr('Actions', 'Ações'), icon: <Users size={16} />, onSelect: () => toast({ title: tr('Invite person', 'Convidar pessoa') }) },
              { id: 'c', label: tr('Flights', 'Voos'), group: tr('Screens', 'Telas'), icon: <Plane size={16} />, onSelect: () => toast({ title: tr('Flights', 'Voos') }) },
              { id: 'd', label: tr('Revenue', 'Receita'), group: tr('Screens', 'Telas'), icon: <TrendingUp size={16} />, onSelect: () => toast({ title: tr('Revenue', 'Receita') }) },
            ]}
          />
        </Demo>
        <Demo name={tr('Spinner and Skeleton', 'Spinner e Skeleton')} code="<Spinner /> <Skeleton width height />">
          <Spinner />
          <Spinner size={30} />
          <div className="kit-skel">
            <Skeleton circle height={44} />
            <div>
              <Skeleton width="60%" />
              <Skeleton />
            </div>
          </div>
        </Demo>
        <Demo name="Alert" code="<Alert tone title onClose />" col>
          <Alert title={tr('Check-in is open', 'Check-in aberto')}>{tr('Closes 40 minutes before departure.', 'Fecha 40 minutos antes da partida.')}</Alert>
          <Alert tone="success" title={tr('Payment approved', 'Pagamento aprovado')} />
          <Alert tone="warning" title={tr('Few seats left', 'Poucos lugares')} action={<Button size="sm">{tr('See', 'Ver')}</Button>}>
            {tr('6 seats left on this flight.', 'Restam 6 assentos neste voo.')}
          </Alert>
          <Alert tone="error" title={tr('Card declined', 'Cartão recusado')} onClose={() => {}}>
            {tr('Check the data and try again.', 'Confira os dados e tente de novo.')}
          </Alert>
        </Demo>
        <Demo name="EmptyState" code="<EmptyState icon title text action />">
          <div className="kit-fill">
            <EmptyState icon={<Inbox size={24} />} title={tr('Nothing here', 'Nada por aqui')} text={tr('When a new booking arrives, it shows in this list.', 'Quando chegar uma reserva nova, ela aparece nesta lista.')} action={<Button size="sm">{tr('Create booking', 'Criar reserva')}</Button>} />
          </div>
        </Demo>
      </div>

      <h2 className="kit-h" id="kit-structure">{tr('Page structure', 'Estrutura de página')}</h2>
      <div className="kit-grid">
        <Demo name={tr('PageHeader and Breadcrumbs', 'PageHeader e Breadcrumbs')} code="<PageHeader title crumbs actions />" wide>
          <div className="kit-fill">
            <PageHeader
              crumbs={[{ label: tr('Home', 'Início'), href: '#/kit' }, { label: tr('Bookings', 'Reservas'), href: '#/kit' }, { label: 'K7Q2MX' }]}
              title={tr('Booking K7Q2MX', 'Reserva K7Q2MX')}
              subtitle={tr('GRU to LIS, 3 passengers, December 12', 'GRU para LIS, 3 passageiros, 12 de dezembro')}
              actions={
                <>
                  <Button variant="outline">{tr('Rebook', 'Remarcar')}</Button>
                  <Button variant="primary">{tr('Issue ticket', 'Emitir bilhete')}</Button>
                </>
              }
            />
          </div>
        </Demo>
        <Demo name="ScrollHint" code="<ScrollHint target label icon />">
          <ScrollHintDemo />
        </Demo>
        <Demo name="Sidebar" code="<Sidebar groups value onChange />">
          <div className="kit-fill" style={{ maxWidth: 260 }}>
            <Sidebar
              value={side}
              onChange={setSide}
              groups={[
                {
                  title: tr('Account', 'Conta'),
                  items: [
                    { id: 'a', label: tr('Profile', 'Perfil'), icon: <UserRound size={17} /> },
                    { id: 'b', label: tr('Notifications', 'Avisos'), icon: <Bell size={17} />, badge: 3 },
                  ],
                },
                {
                  title: tr('Company', 'Empresa'),
                  items: [
                    { id: 'c', label: tr('Team', 'Equipe'), icon: <Users size={17} /> },
                    { id: 'd', label: tr('Plan', 'Plano'), icon: <CreditCard size={17} /> },
                  ],
                },
              ]}
            />
          </div>
        </Demo>
        <Demo name={tr('LineTabs, Pagination and Steps', 'LineTabs, Pagination e Steps')} code="<LineTabs /> <Pagination /> <Steps />" col>
          <LineTabs
            value={ltab}
            onChange={setLtab}
            items={[
              { id: 'a', label: tr('Summary', 'Resumo') },
              { id: 'b', label: tr('Passengers', 'Passageiros'), count: 3 },
              { id: 'c', label: tr('Payment', 'Pagamento') },
            ]}
          />
          <Pagination page={page} pages={12} onChange={setPage} />
          <Steps items={[{ label: tr('Flight', 'Voo') }, { label: tr('Data', 'Dados') }, { label: tr('Pay', 'Pagar') }]} current={step} />
          <div>
            <Button size="sm" variant="soft" onClick={() => setStep((s) => (s + 1) % 4)}>
              {tr('Next step', 'Próximo passo')}
            </Button>
          </div>
        </Demo>
        <Demo name="AppShell" code="<AppShell nav notch brand groups value onChange topbar />" wide>
          <div className="kit-shell">
            <div className="kit-shell__opts">
              <Segmented
                items={[
                  { id: 'top', label: tr('Menu at the top', 'Menu em cima') },
                  { id: 'side', label: tr('Side menu', 'Menu lateral') },
                ]}
                value={shellNav}
                onChange={setShellNav}
              />
              <Segmented
                items={[
                  { id: 'pc', label: tr('Wide screen', 'Tela larga') },
                  { id: 'phone', label: tr('Phone', 'Celular') },
                ]}
                value={phone}
                onChange={setPhone}
              />
              <Segmented
                items={[
                  { id: 'plain', label: tr('Plain', 'Simples') },
                  { id: 'notch', label: tr('With notch', 'Com recorte') },
                ]}
                value={shellNotch}
                onChange={setShellNotch}
              />
            </div>
            <div className={phone === 'phone' ? 'kit-shell__frame kit-shell__frame--phone' : 'kit-shell__frame'}>
              <AppShell
                nav={shellNav}
                notch={shellNotch === 'notch'}
                brand={
                  <>
                    <span className="kit-shell__logo">
                      <Plane size={16} />
                    </span>
                    <span>Rota</span>
                  </>
                }
                groups={[
                  {
                    title: tr('Operation', 'Operação'),
                    items: [
                      { id: 'home', label: tr('Home', 'Início'), icon: <TrendingUp size={17} /> },
                      { id: 'flights', label: tr('Flights', 'Voos'), icon: <PlaneTakeoff size={17} /> },
                      { id: 'bookings', label: tr('Bookings', 'Reservas'), icon: <Ticket size={17} />, badge: 12 },
                      { id: 'team', label: tr('Team', 'Equipe'), icon: <Users size={17} /> },
                    ],
                  },
                  {
                    title: tr('Account', 'Conta'),
                    items: [
                      { id: 'inbox', label: tr('Inbox', 'Caixa de entrada'), icon: <Inbox size={17} />, badge: 3 },
                      { id: 'settings', label: tr('Settings', 'Ajustes'), icon: <Lock size={17} /> },
                    ],
                  },
                ]}
                value={shell}
                onChange={setShell}
                footer="Rota 2.4"
                topbar={
                  <>
                    <IconButton aria-label={tr('Notifications', 'Avisos')}>
                      <Bell size={17} />
                    </IconButton>
                    <Avatar name="Lia Monteiro" size={34} />
                  </>
                }
              >
                <EmptyState icon={<Inbox size={22} />} title={tr('Content area', 'Área de conteúdo')} text={tr('What you put inside the AppShell shows here and scrolls by itself.', 'O que você colocar dentro do AppShell aparece aqui e rola sozinho.')} />
              </AppShell>
            </div>
          </div>
        </Demo>
        <Demo name="HelpDrawer" code="<HelpDrawer title subtitle sections />">
          <HelpDrawer
            title={tr('How to read the flights screen', 'Como ler a tela de voos')}
            subtitle={tr('What each part shows and where the number comes from', 'O que cada parte mostra e de onde vem o número')}
            sections={[
              {
                id: 'columns',
                title: tr('Table columns', 'Colunas da tabela'),
                content: (
                  <HelpTerms
                    items={[
                      { term: tr('Occupancy', 'Ocupação'), text: tr('Seats sold over the total of the plane.', 'Assentos vendidos sobre o total do avião.') },
                      { term: tr('Gate', 'Portão'), text: tr('Changes up to 40 minutes before departure.', 'Muda até 40 minutos antes da partida.') },
                      { term: tr('Delay', 'Atraso'), text: tr('Difference between the planned and the real departure, in minutes.', 'Diferença entre a partida prevista e a real, em minutos.') },
                    ]}
                  />
                ),
              },
              {
                id: 'states',
                title: tr('Flight states', 'Estados do voo'),
                content: (
                  <>
                    <HelpExample badge={<Badge tone="primary">{tr('On time', 'No horário')}</Badge>}>{tr('Departure expected within 15 minutes of the plan.', 'Partida prevista dentro de 15 minutos do planejado.')}</HelpExample>
                    <HelpExample badge={<Badge tone="coral">{tr('Delayed', 'Atrasado')}</Badge>}>{tr('More than 15 minutes after the plan.', 'Mais de 15 minutos depois do planejado.')}</HelpExample>
                  </>
                ),
              },
              {
                id: 'tips',
                title: tr('Tips', 'Dicas'),
                content: <HelpTopics items={[tr('Click a row to see the passengers.', 'Clique em uma linha para ver os passageiros.'), tr('The filter also applies to the exported file.', 'O filtro vale também para o arquivo exportado.')]} />,
              },
            ]}
          >
            <p>{tr('This screen has the departures of the day from all the bases. The numbers are updated every minute.', 'Esta tela junta as partidas do dia de todas as bases. Os números são atualizados a cada minuto.')}</p>
          </HelpDrawer>
        </Demo>
        <Demo name={tr('Card, opens and closes', 'Card, abre e fecha')} code="<Card collapsible title summary defaultOpen />" wide>
          <div className="kit-fill">
            <Card
              collapsible
              title={tr('Accounts', 'Contas')}
              subtitle={tr('Accounts processed in this closing', 'Contas processadas neste fechamento')}
              summary={
                <>
                  <span><b>{fig('1,248')}</b> {tr('accounts', 'contas')}</span>
                  <span><b>12</b> {tr('with errors', 'com erro')}</span>
                  <Badge tone="amber">{tr('3 slow', '3 lentas')}</Badge>
                </>
              }
              action={<Button size="sm" variant="ghost">{tr('Export', 'Exportar')}</Button>}
            >
              <p style={{ margin: 0 }}>{tr('The content of the card goes here, like a table with a filter. It is mounted only the first time the card opens.', 'Aqui entra o conteúdo do cartão, como uma tabela com filtro. Ele só é montado na primeira vez que o cartão abre.')}</p>
            </Card>
          </div>
        </Demo>
        <Demo name="Accordion" code="<Accordion items multiple />" wide>
          <div className="kit-fill">
            <Accordion items={FAQ.slice(0, 3)} defaultOpen={['f1']} />
          </div>
        </Demo>
      </div>

      <h2 className="kit-h" id="kit-data">{tr('Data', 'Dados')}</h2>
      <div className="kit-grid">
        <Demo name="Table" code="<Table columns rows rowKey selected expand />" wide>
          <div className="kit-fill">
            <Table<Member>
              rows={MEMBERS.slice(0, 4)}
              rowKey={(p) => p.id}
              selected={picked}
              onSelectedChange={setPicked}
              expand={(p) => (
                <p className="kit-detail">
                  {p.email}{tr(', last seen', ', último acesso')} {p.last}{tr('. Access:', '. Acesso de')} {ACCESS_LABEL[p.access]}.
                </p>
              )}
              columns={[
                {
                  id: 'n',
                  header: tr('Person', 'Pessoa'),
                  sort: (a, b) => a.name.localeCompare(b.name),
                  cell: (p) => (
                    <div className="tm-person">
                      <Avatar name={p.name} size={32} />
                      <b>{p.name}</b>
                    </div>
                  ),
                },
                { id: 'a', header: tr('Area', 'Área'), cell: (p) => <Badge tone="neutral">{AREA_LABEL[p.area]}</Badge> },
                { id: 'b', header: 'Base', cell: (p) => p.base },
                { id: 't', header: tr('Tasks', 'Tarefas'), align: 'right', sort: (a, b) => a.tasks - b.tasks, cell: (p) => <b>{p.tasks}</b> },
              ]}
            />
          </div>
        </Demo>
        <Demo name={tr('Table with fixed header', 'Table com cabeçalho preso')} code="<Table stickyHeader stickyTop />" wide>
          <div className="kit-fill">
            <Table<Member>
              stickyHeader
              dense
              rows={MEMBERS}
              rowKey={(p) => p.id}
              columns={[
                { id: 'n', header: tr('Person', 'Pessoa'), sort: (a, b) => a.name.localeCompare(b.name), cell: (p) => <b>{p.name}</b> },
                { id: 'e', header: 'E-mail', cell: (p) => p.email },
                { id: 'a', header: tr('Area', 'Área'), cell: (p) => <Badge tone="neutral">{AREA_LABEL[p.area]}</Badge> },
                { id: 'b', header: 'Base', cell: (p) => p.base },
                { id: 't', header: tr('Tasks', 'Tarefas'), align: 'right', sort: (a, b) => a.tasks - b.tasks, cell: (p) => <b>{p.tasks}</b> },
              ]}
            />
          </div>
        </Demo>
        <Demo name="StatCard" code="<StatCard label value delta icon />" col>
          <StatCard label={tr('Bookings today', 'Reservas hoje')} value={fig('1,284')} delta={8.2} caption={tr('against yesterday', 'contra ontem')} icon={<Ticket size={17} />}>
            <Sparkline data={[5, 6, 5.5, 7, 7.4, 8.6, 8.2, 10]} />
          </StatCard>
          <StatCard label={tr('Cancellations', 'Cancelamentos')} value="37" delta={-2.1} caption={tr('against yesterday', 'contra ontem')} icon={<Plane size={17} />} />
        </Demo>
        <Demo name={tr('List, AvatarGroup and Kbd', 'List, AvatarGroup e Kbd')} code="<List><ListItem /></List>" col>
          <List>
            <ListItem leading={<Avatar name="Nuno Barreto" size={34} />} title="Nuno Barreto" text={tr('Operations, GRU', 'Operações, GRU')} trailing={<Badge dot>{tr('Active', 'Ativo')}</Badge>} />
            <ListItem leading={<Avatar name="Isabel Costa" size={34} />} title="Isabel Costa" text={tr('Revenue, GRU', 'Receita, GRU')} trailing={<Kbd>⌘K</Kbd>} />
          </List>
          <AvatarGroup names={MEMBERS.slice(0, 8).map((p) => p.name)} />
        </Demo>
        <Demo name="Timeline" code="<Timeline items />">
          <div className="kit-fill">
            <Timeline items={ACTIVITY} />
          </div>
        </Demo>
        <Demo name="Calendar" code="<Calendar value onChange marks />">
          <Calendar value={day} onChange={setDay} />
        </Demo>
        <Demo name="BarChart" code="<BarChart data max highlight />">
          <div className="kit-fill">
            <BarChart data={USAGE} max={80} highlight={5} format={(v) => `${v}k`} />
          </div>
        </Demo>
        <Demo name="StackedBarChart" code="<StackedBarChart data series />">
          <div className="kit-fill">
            <div className="kit-legend">
              {CHANNELS.map((s, i) => (
                <Legend key={s.name} color={stackColor(CHANNELS, i)} label={s.name} />
              ))}
            </div>
            <StackedBarChart data={SALES} series={CHANNELS} height={190} format={(v) => `${v}k`} />
          </div>
        </Demo>
        <Demo name="Donut" code="<Donut slices label value />">
          <Donut slices={STORAGE} label={tr('Used', 'Usado')} value="37%" />
          <div className="kit-col">
            {STORAGE.map((s) => (
              <Legend key={s.label} color={s.color} label={`${s.label}, ${s.value}%`} />
            ))}
          </div>
        </Demo>
      </div>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={tr('Confirm booking', 'Confirmar reserva')}
        subtitle={tr('GRU to LIS, December 12', 'GRU para LIS, 12 de dezembro')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModal(false)}>
              {tr('Cancel', 'Cancelar')}
            </Button>
            <Button variant="primary" onClick={() => setModal(false)}>
              {tr('Confirm', 'Confirmar')}
            </Button>
          </>
        }
      >
        <div className="form">
          <Input label={tr('Passenger name', 'Nome do passageiro')} placeholder={tr('As it is in the document', 'Como está no documento')} />
          <Select label="Base" value={city} onChange={setCity} options={[{ value: 'gru', label: 'São Paulo' }, { value: 'rec', label: 'Recife' }, { value: 'lis', label: tr('Lisbon', 'Lisboa') }]} />
        </div>
      </Modal>
      <Drawer open={drawer} onClose={() => setDrawer(false)} title={tr('Flight details', 'Detalhes do voo')} subtitle="RT 902, B787-9" footer={<Button onClick={() => setDrawer(false)}>{tr('Close', 'Fechar')}</Button>}>
        <Timeline items={ACTIVITY} />
      </Drawer>

      <h2 className="kit-h" id="kit-travel">{tr('Travel parts', 'Peças de viagem')}</h2>
      <div className="kit-grid">
        <Demo name="Globe" code="<Globe points routes center />" dark>
          <div className="kit-globe">
            <Globe points={AIRPORTS} routes={ROUTES} anchor={{ x: 0.5, y: 0.5 }} />
          </div>
        </Demo>
        <Demo name={tr('Globe, horizon', 'Globe, horizonte')} code={'<Globe view="horizon" fade points routes center />'}>
          <div className="kit-globe">
            <Globe view="horizon" fade points={HORIZON_POINTS} routes={HORIZON_ROUTES} center={{ lat: -62, lon: -58 }} />
          </div>
        </Demo>
        <Demo name="TimeZoneMap" code="<TimeZoneMap value onChange markers />" col>
          <TimeZoneMap value={zone} onChange={setZone} markers={ZONE_MARKERS} onMarkerClick={(m) => setZone(m.zone)} />
          <Badge tone="neutral">{zone}</Badge>
        </Demo>
        <Demo name="TimeZonePicker" code="<TimeZonePicker value onChange places />" col>
          <TimeZonePicker value={office.zone} onChange={(next, place) => setOffice({ zone: next, place: place?.label })} places={ZONE_PLACES} />
          <Badge tone="neutral">{office.place ? `${office.place}, ${office.zone}` : office.zone}</Badge>
        </Demo>
        <div className="pg-stack">
        <Demo name="SeatMap" code="<SeatMap boarded checked free />">
          <div style={{ width: '100%' }}>
            <SeatMap boarded={83} checked={62} free={27} />
          </div>
        </Demo>
        <Demo name="Barcode" code="<Barcode value />">
          <div style={{ width: '100%' }}>
            <Barcode value="K7Q2MX" />
          </div>
        </Demo>
        </div>
      </div>
    </div>
  )
}
