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
  getLocale,
  setLocale,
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
import { ACTIVITY, BOARDING, BOARDING_TICKS, FAQ, MEMBERS, STORAGE, USAGE, type Member } from './people'
import { Logo } from './Logo'
import * as kit from '../kit'
import { version } from '../../package.json'

// contados do próprio kit, para o número não ficar velho a cada versão
const COMPONENTS = Object.entries(kit).filter(([name, value]) => /^[A-Z]/.test(name) && typeof value === 'function').length
import { AIRPORTS, ANCILLARY, FORECAST, FORECAST_COLS, MONTHS, REVENUE, ROUTES, ROUTE_REVENUE } from './data'

const COLORS: [string, string][] = [
  ['--bz-ink', 'Tinta'],
  ['--bz-primary-900', 'Principal 900'],
  ['--bz-primary-800', 'Principal 800'],
  ['--bz-primary-700', 'Principal 700'],
  ['--bz-primary-600', 'Principal 600'],
  ['--bz-primary-500', 'Principal 500'],
  ['--bz-primary-400', 'Principal 400'],
  ['--bz-primary-300', 'Principal 300'],
  ['--bz-primary-200', 'Principal 200'],
  ['--bz-primary-100', 'Principal 100'],
  ['--bz-coral', 'Coral'],
  ['--bz-coral-soft', 'Coral claro'],
  ['--bz-amber', 'Âmbar'],
  ['--bz-amber-soft', 'Âmbar claro'],
  ['--bz-peach', 'Pêssego'],
  ['--bz-digit', 'Placa'],
]

const TYPE: [string, number, number][] = [
  ['Título de página', 36, 700],
  ['Título de cartão', 17, 700],
  ['Valor em destaque', 26, 800],
  ['Texto', 14, 500],
  ['Legenda', 12, 600],
]

const SECTIONS = [{"id":"fundamentos","label":"Fundamentos"},{"id":"acoes","label":"Ações"},{"id":"numeros","label":"Números"},{"id":"graficos","label":"Gráficos"},{"id":"formularios","label":"Formulários"},{"id":"janelas","label":"Janelas"},{"id":"estrutura","label":"Estrutura"},{"id":"dados","label":"Dados"},{"id":"viagem","label":"Viagem"}] as const
type SectionId = (typeof SECTIONS)[number]['id']

/** Barra presa no topo da página do kit: mostra a seção atual e pula entre elas. */
function KitBar({ show }: { show: boolean }) {
  const [section, setSection] = useState<SectionId>('fundamentos')
  useEffect(() => {
    const onScroll = () => {
      let now: SectionId = 'fundamentos'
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
      label="Seções do UX Kit"
      home={
        <a href="#/voos" aria-label="Voltar para Voos">
          <Logo />
        </a>
      }
      lead={
        <>
          <b>Brisa UX Kit</b>
          <small className="bz-sticky__facts">
            <span>
              <b>{COMPONENTS}</b> componentes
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

const CHANNELS = [{ name: 'Site' }, { name: 'Aplicativo' }, { name: 'Agências' }]
const SALES = [
  { label: 'Jun', values: [14, 9, 8] },
  { label: 'Jul', values: [17, 12, 9] },
  { label: 'Ago', values: [15, 12, 8] },
  { label: 'Set', values: [19, 16, 9] },
  { label: 'Out', values: [22, 19, 11] },
  { label: 'Nov', values: [25, 24, 12] },
]

/** Exemplo do useForm: os erros aparecem ao sair do campo ou ao tentar enviar. */
function FormDemo() {
  const toast = useToast()
  const form = useForm({
    initial: { name: '', mail: '', area: null as string | null },
    rules: { name: rules(required(), minLength(3)), mail: rules(required(), email()), area: required('Escolha a área') },
    onSubmit: async (v) => {
      await new Promise((done) => setTimeout(done, 700))
      toast({ title: 'Convite enviado', text: `${v.name} recebe o e-mail em instantes.` })
      form.reset()
    },
  })
  return (
    <form className="form" onSubmit={form.submit} noValidate>
      <Input label="Nome" placeholder="Nome e sobrenome" {...form.field('name')} />
      <Input label="E-mail" placeholder="nome@empresa.com" icon={<Mail size={17} />} {...form.field('mail')} />
      <Select
        label="Área"
        placeholder="Escolha a área"
        options={[
          { value: 'ops', label: 'Operações' },
          { value: 'rec', label: 'Receita' },
          { value: 'atd', label: 'Atendimento' },
        ]}
        {...form.bind('area')}
      />
      <div className="form__actions">
        <Button variant="ghost" disabled={!form.dirty} onClick={() => form.reset()}>
          Limpar
        </Button>
        <Button type="submit" variant="primary" loading={form.submitting} icon={<Send size={16} />}>
          Enviar convite
        </Button>
      </div>
    </form>
  )
}

const HORIZON_POINTS: GlobePoint[] = [
  { id: 'GRU', label: 'São Paulo', lat: -23.43, lon: -46.47, kind: 'hub' },
  { id: 'REC', label: 'Recife', lat: -8.13, lon: -34.92 },
  { id: 'MAO', label: 'Manaus', lat: -3.04, lon: -60.05 },
  { id: 'BOG', label: 'Bogotá', lat: 4.7, lon: -74.15, labelSide: 'left' },
  { id: 'LIM', label: 'Lima', lat: -12.02, lon: -77.11, labelSide: 'left' },
  { id: 'SCL', label: 'Santiago', lat: -33.39, lon: -70.79, labelSide: 'left' },
]
const HORIZON_ROUTES: GlobeRoute[] = HORIZON_POINTS.slice(1).map((p) => ({ from: p.id, to: 'GRU' }))

// Filiais só com o lugar: o kit descobre o fuso de cada uma.
const ZONE_PLACES: TimeZoneMarker[] = [
  { id: 'cwb', label: 'Filial Curitiba', lat: -25.43, lon: -49.27 },
  { id: 'mao', label: 'Filial Manaus', lat: -3.1, lon: -60.02 },
  { id: 'lis', label: 'Escritório Lisboa', lat: 38.72, lon: -9.14 },
  { id: 'yyz', label: 'Cliente Toronto', lat: 43.65, lon: -79.38, tone: 'warn' },
]

const ZONE_MARKERS: TimeZoneMarker[] = [
  { id: 'gru', zone: 'America/Sao_Paulo', label: 'São Paulo' },
  { id: 'lis', zone: 'Europe/Lisbon', label: 'Lisboa' },
  { id: 'mia', zone: 'America/New_York', label: 'Miami' },
  { id: 'jfk', zone: 'America/New_York', label: 'Nova York' },
  { id: 'del', zone: 'Asia/Calcutta', label: 'Délhi' },
  { id: 'nrt', zone: 'Asia/Tokyo', label: 'Tóquio', tone: 'warn' },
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
  { id: 'web', title: 'Site', text: 'Reservas, produção', rate: 12, urgent: true, waiting: 340 },
  { id: 'app', title: 'Aplicativo', text: 'Reservas, produção', rate: 8, urgent: false, waiting: 1280 },
  { id: 'agencias', title: 'Agências', text: 'Portal, produção', rate: 5, urgent: false, waiting: 96 },
  { id: 'parceiros', title: 'Parceiros', text: 'API, produção', rate: 0, urgent: true, waiting: 4 },
  { id: 'balcao', title: 'Balcão', text: 'Aeroportos', rate: 3, urgent: false, waiting: 52 },
  { id: 'totem', title: 'Totens', text: 'Aeroportos', rate: 0, urgent: false, waiting: 0 },
  { id: 'central', title: 'Central', text: 'Atendimento', rate: 2, urgent: false, waiting: 18 },
  { id: 'corporativo', title: 'Corporativo', text: 'Contas de empresa', rate: 6, urgent: false, waiting: 210 },
  { id: 'metabusca', title: 'Metabusca', text: 'Reservas, produção', rate: 4, urgent: false, waiting: 75 },
  { id: 'embarque', title: 'Embarque', text: 'Aeroportos', rate: 7, urgent: true, waiting: 130 },
  { id: 'bagagem', title: 'Bagagem', text: 'Aeroportos', rate: 2, urgent: false, waiting: 44 },
  { id: 'chat', title: 'Chat', text: 'Atendimento', rate: 3, urgent: false, waiting: 61 },
  { id: 'whats', title: 'WhatsApp', text: 'Atendimento', rate: 5, urgent: false, waiting: 220 },
  { id: 'ouvidoria', title: 'Ouvidoria', text: 'Atendimento', rate: 0, urgent: false, waiting: 0 },
  { id: 'financeiro', title: 'Financeiro', text: 'Interno', rate: 2, urgent: false, waiting: 35 },
  { id: 'fidelidade', title: 'Fidelidade', text: 'Interno', rate: 4, urgent: false, waiting: 410 },
  { id: 'marketing', title: 'Marketing', text: 'Interno', rate: 9, urgent: false, waiting: 2900 },
  { id: 'tripulacao', title: 'Tripulação', text: 'Interno', rate: 1, urgent: true, waiting: 3 },
  { id: 'manutencao', title: 'Manutenção', text: 'Interno', rate: 0, urgent: false, waiting: 0 },
  { id: 'salavip', title: 'Sala VIP', text: 'Aeroportos', rate: 1, urgent: false, waiting: 6 },
]

/** O ScrollHint numa caixa que rola, com um botão para ver o balão entrar de novo. */
function ScrollHintDemo() {
  const box = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLParagraphElement>(null)
  const [run, setRun] = useState(0)
  return (
    <div className="kit-fill">
      <div ref={box} style={{ height: 180, overflow: 'auto', borderRadius: 16, border: '1px solid var(--bz-line)', padding: 16 }}>
        <p>O balão aparece no canto de baixo da janela, à direita, um segundo depois do clique.</p>
        <p>Role esta caixa: ele sobe junto e some.</p>
        <div style={{ height: 360 }} />
        <p ref={end}>Esta é a parte que estava abaixo da dobra.</p>
      </div>
      <Button
        variant="soft"
        style={{ marginTop: 12 }}
        onClick={() => {
          if (box.current) box.current.scrollTop = 0
          setRun((n) => n + 1)
        }}
      >
        Mostrar o balão
      </Button>
      {run > 0 && <ScrollHint key={run} target={end} container={box} label="Tem mais embaixo" icon={<ArrowDown size={22} />} delay={1000} />}
    </div>
  )
}

/** O FlowDiagram com dados que mudam: dá para segurar o lote e pôr ou tirar origens. Com `three`, é a versão em 3D. */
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
      value: s.rate > 0 ? (held ? 'parado' : `${s.rate}/s`) : s.urgent ? 'urgente' : 'sem envio',
      caption: `${s.waiting.toLocaleString('pt-BR')} na fila`,
      idle: s.rate === 0 && !s.urgent,
    })),
    { id: 'controle', column: 1, kind: 'hub', title: 'Controle', text: `${sources.length} origens`, active: true },
    { id: 'fila', column: 2, kind: 'queue', title: 'Fila de envio', value: held ? '9.420' : '1.790', queue: { value: held ? 9420 : 1790, max: 10000 }, tone: held ? 'bad' : 'default', badge: held ? 'Lote parado' : undefined },
    { id: 'auditoria', column: 2, kind: 'dot', title: 'Auditoria' },
    { id: 'envio', column: 3, kind: 'meter', title: 'Serviço de e-mail', text: '14 por segundo', value: sent.toLocaleString('pt-BR'), caption: 'de 50.000 em 24 horas', meter: { value: sent, max: 50000, markAt: 0.8 }, tone: held ? 'bad' : 'default' },
  ]
  const links: FlowLink[] = [
    ...sources.filter((s) => s.rate > 0).map((s) => ({ from: s.id, to: 'controle', rate: s.rate, held })),
    ...sources.filter((s) => s.rate === 0).map((s) => ({ from: s.id, to: 'controle', tone: s.urgent ? ('coral' as const) : ('neutral' as const), rate: s.urgent ? 1 : 0 })),
    { from: 'controle', to: 'fila', rate: 20, held },
    { from: 'controle', to: 'auditoria', tone: 'neutral', rate: 1 },
    { from: 'fila', to: 'envio', tone: 'coral', rate: 4, weight: 5, label: 'Urgente, 2/s reservados' },
    { from: 'fila', to: 'envio', rate: 14, weight: 11, held, label: held ? 'Lote parado' : 'Lote, 12/s' },
  ]
  return (
    <>
      {three ? (
        <FlowDiagram3D
          nodes={nodes}
          links={links}
          height={460}
          aria-label="Envio de e-mail das origens até o serviço, em 3D"
          renderDetail={(n) => (
            <div style={{ display: 'grid', gap: 10 }}>
              <small style={{ color: 'var(--bz-muted)' }}>{n.text}</small>
              <strong style={{ fontSize: 20 }}>{n.title}</strong>
              {n.value && <span style={{ fontSize: 30, fontWeight: 800 }}>{n.value}</span>}
              {n.caption && <span style={{ color: 'var(--bz-ink-2)' }}>{n.caption}</span>}
              <div>
                <Button size="sm" variant="soft" onClick={() => toast({ title: n.title, text: 'Aqui vai a ação do app', tone: 'info' })}>
                  Abrir
                </Button>
              </div>
            </div>
          )}
        />
      ) : (
        <FlowDiagram nodes={nodes} links={links} height={420} aria-label="Envio de e-mail das origens até o serviço" onNodeClick={(n) => toast({ title: n.title, text: n.text, tone: 'info' })} />
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button size="sm" variant="soft" onClick={() => setHeld((h) => !h)}>
          {held ? 'Soltar o lote' : 'Segurar o lote'}
        </Button>
        <Button size="sm" variant="outline" disabled={count >= FLOW_SOURCES.length} onClick={() => setCount((c) => c + 1)}>
          Mais uma origem
        </Button>
        <Button size="sm" variant="outline" disabled={count <= 1} onClick={() => setCount((c) => c - 1)}>
          Menos uma
        </Button>
        <Button size="sm" variant="outline" onClick={() => setCount((c) => (c === FLOW_SOURCES.length ? 5 : FLOW_SOURCES.length))}>
          {count === FLOW_SOURCES.length ? 'Só 5 origens' : `Todas as ${FLOW_SOURCES.length}`}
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
  const [chips, setChips] = useState(['Praia', 'Serra', 'Cidade'])
  const [chip, setChip] = useState('Praia')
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
  const [shell, setShell] = useState<'inicio' | 'voos' | 'reservas' | 'equipe' | 'caixa' | 'ajustes'>('inicio')
  const [phone, setPhone] = useState<'pc' | 'cel'>('pc')
  const [lang, setLang] = useState(getLocale() === 'en' ? 'en' : 'pt')

  return (
    <main className="kit">
      <section className="app-hero">
        <div>
          <p className="app-hero__date">Brisa UX Kit, versão {version}</p>
          <h1>Tudo que monta as telas do Rota</h1>
          <p className="app-hero__sub">
            Tokens em <code>src/kit/tokens.css</code>, estilos em <code>src/kit/kit.css</code> e componentes React em <code>src/kit</code>.
          </p>
        </div>
        <div className="app-hero__counters">
          <FlipCounter label="Componentes" value={String(COMPONENTS)} caption="prontos para usar" />
          <FlipCounter label="Tokens" value="73" caption="cores, raios, sombras" />
        </div>
      </section>

      <div ref={heroEnd} className="bz-sticky__mark" aria-hidden />
      <KitBar show={past} />
      <ScrollHint target={charts} label="Gráficos mais abaixo" icon={<TrendingUp size={22} />} />
      <StickyBarExtra>
        <small>Tema</small>
        <b style={{ textTransform: 'capitalize' }}>{theme}</b>
      </StickyBarExtra>

      <h2 className="kit-h" id="kit-fundamentos">Fundamentos</h2>
      <div className="kit-grid">
        <Card title="Cores" subtitle="Variáveis CSS, mude em tokens.css" className="kit-demo--wide">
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
        <Card title="Temas" subtitle="ThemePicker troca a paleta e ModeSwitch troca entre claro e escuro" className="kit-demo--wide">
          <ThemePicker />
          <div className="theme-mode">
            <div>
              <b>Modo</b>
              <small>No automático, segue o sistema do aparelho</small>
            </div>
            <ModeSwitch />
          </div>
          <div className="theme-mode">
            <div>
              <b>Idioma do kit</b>
              <small>setLocale troca os textos que o kit escreve sozinho, como datas e botões de fechar</small>
            </div>
            <Segmented
              items={[
                { id: 'pt', label: 'Português' },
                { id: 'en', label: 'English' },
              ]}
              value={lang}
              onChange={(id) => {
                setLang(id)
                setLocale(id === 'en' ? 'en' : 'pt-BR')
              }}
            />
          </div>
        </Card>
      </div>
      <div className="kit-grid kit-grid--3">
        <Card title="Tipografia" subtitle="Urbanist, variável de 100 a 900">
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
        <Card title="Raio e sombra" subtitle="Cantos bem redondos e sombra esverdeada">
          <div className="kit-radius">
            {['sm', 'md', 'lg', 'xl'].map((r) => (
              <div key={r} style={{ borderRadius: `var(--bz-r-${r})` }}>
                {r}
              </div>
            ))}
          </div>
        </Card>
        <Card title="Superfícies" subtitle="Vidro claro, cartão escuro e vidro sobre escuro">
          <div className="kit-surfaces">
            <div className="bz-card">Vidro</div>
            <div className="bz-card bz-card--dark">
              Escuro
              <div className="bz-glass">Vidro</div>
            </div>
          </div>
        </Card>
      </div>

      <h2 className="kit-h" id="kit-acoes">Ações e navegação</h2>
      <div className="kit-grid">
        <Demo name="Button" code="<Button variant size icon />">
          <Button icon={<Search size={16} />}>Buscar</Button>
          <Button variant="primary" icon={<Send size={16} />}>
            Enviar
          </Button>
          <Button variant="soft">Suave</Button>
          <Button variant="ghost">Fantasma</Button>
          <Button variant="outline">Contorno</Button>
          <Button variant="danger">Perigo</Button>
          <Button variant="primary" loading>
            Salvando
          </Button>
          <Button size="sm">Pequeno</Button>
          <IconButton dot aria-label="Avisos">
            <Bell size={18} />
          </IconButton>
        </Demo>
        <Demo name="NavTabs" code="<NavTabs items value onChange />">
          <NavTabs
            value={tab}
            onChange={setTab}
            items={[
              { id: 'a', label: 'Voos', icon: <Plane size={16} /> },
              { id: 'b', label: 'Reservas', icon: <Ticket size={16} /> },
              { id: 'c', label: 'Receita', icon: <TrendingUp size={16} /> },
            ]}
          />
        </Demo>
        <Demo name="Segmented" code="<Segmented items value onChange />">
          <Segmented
            value={seg}
            onChange={setSeg}
            items={[
              { id: 'x', label: 'Todas', count: 12 },
              { id: 'y', label: 'Confirmadas', count: 9 },
              { id: 'z', label: 'Pendentes', count: 2 },
            ]}
          />
        </Demo>
        <Demo name="Badge e Delta" code="<Badge tone dot /> <Delta value />">
          <Badge dot>No horário</Badge>
          <Badge tone="coral" dot>
            Atrasado
          </Badge>
          <Badge tone="amber">Pendente</Badge>
          <Badge tone="neutral">Econômica</Badge>
          <Badge tone="dark">Executiva</Badge>
          <Badge tone="solid-coral" dot>
            Quase cheio
          </Badge>
          <Delta value={12.4} />
          <Delta value={-3} />
        </Demo>
        <Demo name="SearchBar e Field" code="<SearchBar><Field /></SearchBar>" wide>
          <div style={{ width: '100%' }}>
            <SearchBar count="13 voos" action={<Button icon={<Search size={17} />}>Buscar</Button>}>
              <Field icon={<PlaneTakeoff size={19} />} label="De" value="Qualquer base" chevron />
              <Field icon={<CalendarDays size={19} />} label="Datas" value="28 nov a 4 dez" />
            </SearchBar>
          </div>
        </Demo>
      </div>

      <h2 className="kit-h" id="kit-numeros">Números e progresso</h2>
      <div className="kit-grid">
        <Demo name="FlipCounter" code="<FlipCounter label value caption />">
          <FlipCounter label="Pontualidade" value="93,6%" caption="+1,8 pt" />
          <FlipCounter label="Receita" value="84,2M" caption="R$ no mês" />
        </Demo>
        <Demo name="ProgressBar e SegmentBar" code="<ProgressBar value /> <SegmentBar value alert />">
          <div className="kit-col">
            <ProgressBar value={78} />
            <ProgressBar value={56} tone="amber" />
            <SegmentBar value={72} />
            <SegmentBar value={92} alert />
          </div>
        </Demo>
        <Demo name="Ring" code="<Ring value label />" dark>
          <Ring value={86.4} label="malha" />
          <div className="kit-col" style={{ maxWidth: 160 }}>
            <ProgressBar value={78} tone="amber" />
            <ProgressBar value={84} tone="mint" />
            <ProgressBar value={89} tone="white" />
          </div>
        </Demo>
        <Demo name="Avatar, Stars e Legend" code="<Avatar name /> <Stars value />">
          <Avatar name="Lia Monteiro" size={44} />
          <Avatar name="Nuno Barreto" size={44} />
          <Avatar name="Isabel Costa" size={44} />
          <Stars value={4} size={16} />
          <Legend color="var(--bz-primary-text)" label="Este ano" line="solid" />
          <Legend color="#9db0b3" label="Ano passado" line="dashed" />
        </Demo>
      </div>

      <h2 ref={charts} className="kit-h" id="kit-graficos">Gráficos</h2>
      <div className="kit-grid">
        <Demo name="AreaChart" code="<AreaChart series labels max forecastFrom />" wide>
          <div style={{ width: '100%' }}>
            <AreaChart
              height={200}
              labels={MONTHS}
              max={120}
              format={(v) => `${v}M`}
              forecastFrom={10}
              forecastLabel="Previsão"
              series={[
                { id: 'a', name: 'Ano passado', data: REVENUE.last, variant: 'dashed' },
                { id: 'b', name: 'Previsão', data: REVENUE.forecast, variant: 'forecast', endDot: true },
                { id: 'c', name: 'Este ano', data: REVENUE.year, area: true, dots: true },
              ]}
            />
          </div>
        </Demo>
        <Demo name="SkylineChart" code="<SkylineChart data now nowLabel ticks callout />" wide>
          <div className="kit-fill">
            <SkylineChart
              data={BOARDING}
              now={22.1}
              nowLabel="AGORA 11:02"
              ticks={BOARDING_TICKS}
              callout={{ index: 19, label: '09:40 · 3,1× mais lento' }}
              format={(v) => `${v} min de embarque`}
            />
          </div>
        </Demo>
        <Demo name="Gauge" code="<Gauge slices label value />" dark>
          <Gauge slices={ANCILLARY} label="Total" value="R$ 13,1M" />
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
      </div>

      <h2 className="kit-h" id="kit-formularios">Formulários</h2>
      <div className="kit-grid">
        <Demo name="Input e Textarea" code="<Input label hint error icon />" col>
          <Input label="E-mail" icon={<Mail size={16} />} placeholder="nome@empresa.com" value={text} onChange={(e) => setText(e.target.value)} hint="Usado para entrar" />
          <Input label="Senha" type="password" icon={<Lock size={16} />} defaultValue="1234" error="A senha tem pelo menos 6 letras" />
          <Input label="Matrícula" value="RT-00412" disabled readOnly />
          <Textarea label="Observação" optional rows={2} placeholder="Escreva aqui" />
        </Demo>
        <Demo name="Select e DatePicker" code="<Select options value onChange />" col>
          <Select
            label="Base"
            searchable
            value={city}
            onChange={setCity}
            options={[
              { value: 'gru', label: 'São Paulo', hint: 'GRU', icon: <Plane size={16} /> },
              { value: 'rec', label: 'Recife', hint: 'REC', icon: <Plane size={16} /> },
              { value: 'lis', label: 'Lisboa', hint: 'LIS', icon: <Plane size={16} /> },
            ]}
          />
          <DatePicker label="Data da viagem" value={date} onChange={setDate} min={new Date()} />
          <NumberField label="Passageiros" value={qty} onChange={setQty} min={1} max={9} />
        </Demo>
        <Demo name="Checkbox, RadioGroup e Switch" code="<Checkbox /> <RadioGroup /> <Switch />" col>
          <Checkbox label="Bagagem despachada" hint="Até 23 kg" checked={checks.a} onChange={(v) => setChecks((c) => ({ ...c, a: v }))} />
          <Checkbox label="Seguro viagem" checked={checks.b} onChange={(v) => setChecks((c) => ({ ...c, b: v }))} />
          <Divider />
          <RadioGroup
            label="Cabine"
            variant="cards"
            value={radio}
            onChange={setRadio}
            options={[
              { value: 'a', label: 'Econômica', hint: 'Mais em conta' },
              { value: 'b', label: 'Conforto', hint: 'Mais espaço' },
              { value: 'c', label: 'Executiva', hint: 'Poltrona cama' },
            ]}
          />
          <Divider />
          <Switch label="Avisar por e-mail" hint="Um aviso a cada mudança de voo" checked={on} onChange={setOn} />
        </Demo>
        <Demo name="Slider, Chip e FileDrop" code="<Slider /> <Chip /> <FileDrop />" col>
          <Slider label="Preço máximo" value={range} onChange={setRange} min={10} max={100} step={5} format={(v) => `R$ ${v}0`} />
          <div className="chips">
            {chips.map((c) => (
              <Chip key={c} selected={c === chip} onClick={() => setChip(c)} onRemove={() => setChips((l) => l.filter((x) => x !== c))}>
                {c}
              </Chip>
            ))}
            {chips.length < 3 && (
              <Button size="sm" variant="ghost" onClick={() => setChips(['Praia', 'Serra', 'Cidade'])}>
                Repor
              </Button>
            )}
          </div>
          <FileDrop hint="PDF até 5 MB" accept=".pdf" onFiles={(f) => toast({ title: 'Arquivo recebido', text: f[0].name })} />
        </Demo>
        <Demo name="useForm" code="const form = useForm({ initial, rules, onSubmit })" col>
          <FormDemo />
        </Demo>
        <Demo name="Combobox e MultiCombobox" code="<Combobox options value onChange />" col>
          <Combobox
            label="Responsável"
            hint="Digite para buscar entre 23 pessoas"
            placeholder="Buscar pessoa"
            icon={<UserRound size={17} />}
            options={MEMBERS.map((p) => ({ value: p.id, label: p.name, hint: `${p.area}, ${p.base}` }))}
            value={person}
            onChange={setPerson}
          />
          <MultiCombobox
            label="Bases"
            placeholder="Buscar aeroporto"
            options={AIRPORTS.map((a) => ({ value: a.id, label: a.id }))}
            value={bases}
            onChange={setBases}
          />
        </Demo>
        <Demo name="DateRangePicker e TimePicker" code="<DateRangePicker value onChange />" col>
          <DateRangePicker label="Período" value={period} onChange={setPeriod} />
          <TimePicker label="Horário de partida" value={time} onChange={setTime} />
        </Demo>
      </div>

      <h2 className="kit-h" id="kit-janelas">Janelas, menus e avisos</h2>
      <div className="kit-grid">
        <Demo name="Modal e Drawer" code="<Modal open onClose title footer />">
          <Button onClick={() => setModal(true)}>Abrir janela</Button>
          <Button variant="outline" onClick={() => setFull(true)}>
            Janela cheia
          </Button>
          <Modal open={full} onClose={() => setFull(false)} size="full" title="Relatório do mês" subtitle="Modal com size full: ocupa quase a janela toda e o corpo rola por dentro" footer={<Button onClick={() => setFull(false)}>Fechar</Button>}>
            <div className="kit-fullmodal">
              {USAGE.map((u) => (
                <StatCard key={u.label} label={u.label} value={u.value} caption="reservas, em milhares" />
              ))}
            </div>
          </Modal>
          <Button variant="soft" onClick={() => setDrawer(true)}>
            Abrir gaveta
          </Button>
        </Demo>
        <Demo name="Menu, Popover e Tooltip" code="<Menu trigger items />">
          <Menu
            placement="bottom-start"
            trigger={
              <Button variant="outline" icon={<MoreHorizontal size={16} />}>
                Ações
              </Button>
            }
            items={[
              { id: 'e', label: 'Editar', icon: <Pencil size={16} /> },
              { id: 'c', label: 'Duplicar', icon: <Copy size={16} />, hint: '⌘D' },
              { id: 'd', label: 'Apagar', icon: <Trash2 size={16} />, danger: true, divider: true },
            ]}
          />
          <Popover placement="bottom" width={250} trigger={<Button variant="soft">Popover</Button>}>
            {(close) => (
              <div className="kit-col">
                <b>Compartilhar painel</b>
                <small>Quem tiver o link vê os números de hoje.</small>
                <Button size="sm" onClick={close}>
                  Copiar link
                </Button>
              </div>
            )}
          </Popover>
          <Tooltip label="Dica curta sobre o botão">
            <IconButton aria-label="Avisos">
              <Bell size={18} />
            </IconButton>
          </Tooltip>
        </Demo>
        <Demo name="Toast" code="const toast = useToast()">
          <Button size="sm" variant="soft" onClick={() => toast({ title: 'Reserva salva', text: 'K7Q2MX, GRU para LIS' })}>
            Sucesso
          </Button>
          <Button size="sm" variant="soft" onClick={() => toast({ title: 'Voo atrasado', text: 'RT 317 sai às 14:20', tone: 'warning' })}>
            Atenção
          </Button>
          <Button size="sm" variant="soft" onClick={() => toast({ title: 'Não deu para salvar', text: 'Tente de novo em instantes', tone: 'error' })}>
            Erro
          </Button>
          <Button size="sm" variant="soft" onClick={() => toast({ title: 'Linha apagada', tone: 'info', action: { label: 'Desfazer', onClick: () => {} } })}>
            Com ação
          </Button>
        </Demo>
        <Demo name="Confirmação e paleta de comandos" code="const confirm = useConfirm()">
          <Button
            variant="outline"
            icon={<Trash2 size={16} />}
            onClick={async () => {
              const ok = await confirm({ title: 'Excluir a reserva K7Q2MX?', text: 'A reserva some da lista e o assento volta a ficar livre.', confirmLabel: 'Excluir', danger: true })
              toast(ok ? { title: 'Reserva excluída' } : { title: 'Nada foi excluído', tone: 'info' })
            }}
          >
            Excluir reserva
          </Button>
          <Button variant="soft" icon={<Search size={16} />} onClick={() => setCmd(true)}>
            Abrir paleta
          </Button>
          <CommandPalette
            open={cmd}
            onClose={() => setCmd(false)}
            commands={[
              { id: 'a', label: 'Nova reserva', group: 'Ações', icon: <Ticket size={16} />, hint: 'N', onSelect: () => toast({ title: 'Nova reserva' }) },
              { id: 'b', label: 'Convidar pessoa', group: 'Ações', icon: <Users size={16} />, onSelect: () => toast({ title: 'Convidar pessoa' }) },
              { id: 'c', label: 'Voos', group: 'Telas', icon: <Plane size={16} />, onSelect: () => toast({ title: 'Voos' }) },
              { id: 'd', label: 'Receita', group: 'Telas', icon: <TrendingUp size={16} />, onSelect: () => toast({ title: 'Receita' }) },
            ]}
          />
        </Demo>
        <Demo name="Spinner e Skeleton" code="<Spinner /> <Skeleton width height />">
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
          <Alert title="Check-in aberto">Fecha 40 minutos antes da partida.</Alert>
          <Alert tone="success" title="Pagamento aprovado" />
          <Alert tone="warning" title="Poucos lugares" action={<Button size="sm">Ver</Button>}>
            Restam 6 assentos neste voo.
          </Alert>
          <Alert tone="error" title="Cartão recusado" onClose={() => {}}>
            Confira os dados e tente de novo.
          </Alert>
        </Demo>
        <Demo name="EmptyState" code="<EmptyState icon title text action />">
          <div className="kit-fill">
            <EmptyState icon={<Inbox size={24} />} title="Nada por aqui" text="Quando chegar uma reserva nova, ela aparece nesta lista." action={<Button size="sm">Criar reserva</Button>} />
          </div>
        </Demo>
      </div>

      <h2 className="kit-h" id="kit-estrutura">Estrutura de página</h2>
      <div className="kit-grid">
        <Demo name="PageHeader e Breadcrumbs" code="<PageHeader title crumbs actions />" wide>
          <div className="kit-fill">
            <PageHeader
              crumbs={[{ label: 'Início', href: '#/kit' }, { label: 'Reservas', href: '#/kit' }, { label: 'K7Q2MX' }]}
              title="Reserva K7Q2MX"
              subtitle="GRU para LIS, 3 passageiros, 12 de dezembro"
              actions={
                <>
                  <Button variant="outline">Remarcar</Button>
                  <Button variant="primary">Emitir bilhete</Button>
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
                  title: 'Conta',
                  items: [
                    { id: 'a', label: 'Perfil', icon: <UserRound size={17} /> },
                    { id: 'b', label: 'Avisos', icon: <Bell size={17} />, badge: 3 },
                  ],
                },
                {
                  title: 'Empresa',
                  items: [
                    { id: 'c', label: 'Equipe', icon: <Users size={17} /> },
                    { id: 'd', label: 'Plano', icon: <CreditCard size={17} /> },
                  ],
                },
              ]}
            />
          </div>
        </Demo>
        <Demo name="LineTabs, Pagination e Steps" code="<LineTabs /> <Pagination /> <Steps />" col>
          <LineTabs
            value={ltab}
            onChange={setLtab}
            items={[
              { id: 'a', label: 'Resumo' },
              { id: 'b', label: 'Passageiros', count: 3 },
              { id: 'c', label: 'Pagamento' },
            ]}
          />
          <Pagination page={page} pages={12} onChange={setPage} />
          <Steps items={[{ label: 'Voo' }, { label: 'Dados' }, { label: 'Pagar' }]} current={step} />
          <div>
            <Button size="sm" variant="soft" onClick={() => setStep((s) => (s + 1) % 4)}>
              Próximo passo
            </Button>
          </div>
        </Demo>
        <Demo name="AppShell" code="<AppShell brand groups value onChange topbar />" wide>
          <div className="kit-shell">
            <Segmented
              items={[
                { id: 'pc', label: 'Tela larga' },
                { id: 'cel', label: 'Celular' },
              ]}
              value={phone}
              onChange={setPhone}
            />
            <div className={phone === 'cel' ? 'kit-shell__frame kit-shell__frame--phone' : 'kit-shell__frame'}>
              <AppShell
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
                    title: 'Operação',
                    items: [
                      { id: 'inicio', label: 'Início', icon: <TrendingUp size={17} /> },
                      { id: 'voos', label: 'Voos', icon: <PlaneTakeoff size={17} /> },
                      { id: 'reservas', label: 'Reservas', icon: <Ticket size={17} />, badge: 12 },
                      { id: 'equipe', label: 'Equipe', icon: <Users size={17} /> },
                    ],
                  },
                  {
                    title: 'Conta',
                    items: [
                      { id: 'caixa', label: 'Caixa de entrada', icon: <Inbox size={17} />, badge: 3 },
                      { id: 'ajustes', label: 'Ajustes', icon: <Lock size={17} /> },
                    ],
                  },
                ]}
                value={shell}
                onChange={setShell}
                footer="Rota 2.4"
                topbar={
                  <>
                    <IconButton aria-label="Avisos">
                      <Bell size={17} />
                    </IconButton>
                    <Avatar name="Lia Monteiro" size={34} />
                  </>
                }
              >
                <EmptyState icon={<Inbox size={22} />} title="Área de conteúdo" text="O que você colocar dentro do AppShell aparece aqui e rola sozinho." />
              </AppShell>
            </div>
          </div>
        </Demo>
        <Demo name="HelpDrawer" code="<HelpDrawer title subtitle sections />">
          <HelpDrawer
            title="Como ler a tela de voos"
            subtitle="O que cada parte mostra e de onde vem o número"
            sections={[
              {
                id: 'colunas',
                title: 'Colunas da tabela',
                content: (
                  <HelpTerms
                    items={[
                      { term: 'Ocupação', text: 'Assentos vendidos sobre o total do avião.' },
                      { term: 'Portão', text: 'Muda até 40 minutos antes da partida.' },
                      { term: 'Atraso', text: 'Diferença entre a partida prevista e a real, em minutos.' },
                    ]}
                  />
                ),
              },
              {
                id: 'estados',
                title: 'Estados do voo',
                content: (
                  <>
                    <HelpExample badge={<Badge tone="primary">No horário</Badge>}>Partida prevista dentro de 15 minutos do planejado.</HelpExample>
                    <HelpExample badge={<Badge tone="coral">Atrasado</Badge>}>Mais de 15 minutos depois do planejado.</HelpExample>
                  </>
                ),
              },
              {
                id: 'dicas',
                title: 'Dicas',
                content: <HelpTopics items={['Clique em uma linha para ver os passageiros.', 'O filtro vale também para o arquivo exportado.']} />,
              },
            ]}
          >
            <p>Esta tela junta as partidas do dia de todas as bases. Os números são atualizados a cada minuto.</p>
          </HelpDrawer>
        </Demo>
        <Demo name="Card, abre e fecha" code="<Card collapsible title summary defaultOpen />" wide>
          <div className="kit-fill">
            <Card
              collapsible
              title="Contas"
              subtitle="Contas processadas neste fechamento"
              summary={
                <>
                  <span><b>1.248</b> contas</span>
                  <span><b>12</b> com erro</span>
                  <Badge tone="amber">3 lentas</Badge>
                </>
              }
              action={<Button size="sm" variant="ghost">Exportar</Button>}
            >
              <p style={{ margin: 0 }}>Aqui entra o conteúdo do cartão, como uma tabela com filtro. Ele só é montado na primeira vez que o cartão abre.</p>
            </Card>
          </div>
        </Demo>
        <Demo name="Accordion" code="<Accordion items multiple />" wide>
          <div className="kit-fill">
            <Accordion items={FAQ.slice(0, 3)} defaultOpen={['f1']} />
          </div>
        </Demo>
      </div>

      <h2 className="kit-h" id="kit-dados">Dados</h2>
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
                  {p.email}, último acesso {p.last}. Acesso de {p.access}.
                </p>
              )}
              columns={[
                {
                  id: 'n',
                  header: 'Pessoa',
                  sort: (a, b) => a.name.localeCompare(b.name),
                  cell: (p) => (
                    <div className="tm-person">
                      <Avatar name={p.name} size={32} />
                      <b>{p.name}</b>
                    </div>
                  ),
                },
                { id: 'a', header: 'Área', cell: (p) => <Badge tone="neutral">{p.area}</Badge> },
                { id: 'b', header: 'Base', cell: (p) => p.base },
                { id: 't', header: 'Tarefas', align: 'right', sort: (a, b) => a.tasks - b.tasks, cell: (p) => <b>{p.tasks}</b> },
              ]}
            />
          </div>
        </Demo>
        <Demo name="Table com cabeçalho preso" code="<Table stickyHeader stickyTop />" wide>
          <div className="kit-fill">
            <Table<Member>
              stickyHeader
              dense
              rows={MEMBERS}
              rowKey={(p) => p.id}
              columns={[
                { id: 'n', header: 'Pessoa', sort: (a, b) => a.name.localeCompare(b.name), cell: (p) => <b>{p.name}</b> },
                { id: 'e', header: 'E-mail', cell: (p) => p.email },
                { id: 'a', header: 'Área', cell: (p) => <Badge tone="neutral">{p.area}</Badge> },
                { id: 'b', header: 'Base', cell: (p) => p.base },
                { id: 't', header: 'Tarefas', align: 'right', sort: (a, b) => a.tasks - b.tasks, cell: (p) => <b>{p.tasks}</b> },
              ]}
            />
          </div>
        </Demo>
        <Demo name="StatCard" code="<StatCard label value delta icon />" col>
          <StatCard label="Reservas hoje" value="1.284" delta={8.2} caption="contra ontem" icon={<Ticket size={17} />}>
            <Sparkline data={[5, 6, 5.5, 7, 7.4, 8.6, 8.2, 10]} />
          </StatCard>
          <StatCard label="Cancelamentos" value="37" delta={-2.1} caption="contra ontem" icon={<Plane size={17} />} />
        </Demo>
        <Demo name="List, AvatarGroup e Kbd" code="<List><ListItem /></List>" col>
          <List>
            <ListItem leading={<Avatar name="Nuno Barreto" size={34} />} title="Nuno Barreto" text="Operações, GRU" trailing={<Badge dot>Ativo</Badge>} />
            <ListItem leading={<Avatar name="Isabel Costa" size={34} />} title="Isabel Costa" text="Receita, GRU" trailing={<Kbd>⌘K</Kbd>} />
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
          <Donut slices={STORAGE} label="Usado" value="37%" />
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
        title="Confirmar reserva"
        subtitle="GRU para LIS, 12 de dezembro"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModal(false)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={() => setModal(false)}>
              Confirmar
            </Button>
          </>
        }
      >
        <div className="form">
          <Input label="Nome do passageiro" placeholder="Como está no documento" />
          <Select label="Base" value={city} onChange={setCity} options={[{ value: 'gru', label: 'São Paulo' }, { value: 'rec', label: 'Recife' }, { value: 'lis', label: 'Lisboa' }]} />
        </div>
      </Modal>
      <Drawer open={drawer} onClose={() => setDrawer(false)} title="Detalhes do voo" subtitle="RT 902, B787-9" footer={<Button onClick={() => setDrawer(false)}>Fechar</Button>}>
        <Timeline items={ACTIVITY} />
      </Drawer>

      <h2 className="kit-h" id="kit-viagem">Peças de viagem</h2>
      <div className="kit-grid">
        <Demo name="Globe" code="<Globe points routes center />" dark>
          <div className="kit-globe">
            <Globe points={AIRPORTS} routes={ROUTES} anchor={{ x: 0.5, y: 0.5 }} />
          </div>
        </Demo>
        <Demo name="Globe, horizonte" code={'<Globe view="horizon" fade points routes center />'}>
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
    </main>
  )
}
