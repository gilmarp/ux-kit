import { useEffect, useState } from 'react'
import { Armchair, Bell, CalendarDays, ChevronDown, Hotel, KanbanSquare, LayoutGrid, LogOut, Moon, Palette, Plane, PlaneLanding, PlaneTakeoff, Search, Settings as Gear, Ticket, Sun, TrendingUp, Users } from 'lucide-react'
import {
  Avatar,
  Button,
  CommandPalette,
  ConfirmProvider,
  Field,
  FlipCounter,
  IconButton,
  Menu,
  NavTabs,
  Popover,
  SearchBar,
  SwapButton,
  THEMES,
  Timeline,
  ToastProvider,
  Tooltip,
  setMode,
  setTheme,
  useConfirm,
  useHotkey,
  type Command,
} from '../kit'
import { HERO, USER, type PageId } from './data'
import { Flights } from './Flights'
import { Bookings } from './Bookings'
import { Hotels } from './Hotels'
import { Revenue } from './Revenue'
import { KitPage } from './KitPage'
import { Team } from './Team'
import { Tasks } from './Tasks'
import { Settings } from './Settings'
import { Login } from './Login'
import { NOTICES } from './people'
import { Logo } from './Logo'
import './app.css'

type Route = PageId | 'equipe' | 'tarefas' | 'ajustes' | 'entrar' | 'kit'
const PAGES: Route[] = ['voos', 'reservas', 'hoteis', 'receita', 'equipe', 'tarefas', 'ajustes', 'entrar', 'kit']
const isPanel = (r: Route): r is PageId => r in HERO

const TABS = [
  { id: 'voos' as const, label: 'Voos', icon: <Plane size={16} /> },
  { id: 'reservas' as const, label: 'Reservas', icon: <Ticket size={16} /> },
  { id: 'hoteis' as const, label: 'Hotéis', icon: <Hotel size={16} /> },
  { id: 'receita' as const, label: 'Receita', icon: <TrendingUp size={16} /> },
  { id: 'equipe' as const, label: 'Equipe', icon: <Users size={16} /> },
  { id: 'tarefas' as const, label: 'Tarefas', icon: <KanbanSquare size={16} /> },
]

function readHash(): Route {
  const h = window.location.hash.replace('#/', '') as Route
  return PAGES.includes(h) ? h : 'voos'
}

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="app-clock">
      <span>São Paulo</span>
      <b>{now.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</b>
    </div>
  )
}

export function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <Shell />
      </ConfirmProvider>
    </ToastProvider>
  )
}

function Shell() {
  const [route, setRoute] = useState<Route>(readHash)

  useEffect(() => {
    const on = () => setRoute(readHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = (r: Route) => {
    window.location.hash = `/${r}`
  }

  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const hero = isPanel(route) ? HERO[route] : null
  const [seen, setSeen] = useState(false)
  const confirm = useConfirm()
  const [palette, setPalette] = useState(false)
  useHotkey('mod+k', () => setPalette((p) => !p))

  const leave = async () => {
    if (await confirm({ title: 'Sair do Rota?', text: 'Você vai precisar entrar de novo para ver a malha.', confirmLabel: 'Sair', danger: true })) go('entrar')
  }
  const commands: Command[] = [
    ...TABS.map((tab) => ({ id: tab.id, label: tab.label, group: 'Telas', icon: tab.icon, onSelect: () => go(tab.id) })),
    { id: 'ajustes', label: 'Ajustes', group: 'Telas', icon: <Gear size={16} />, keywords: 'conta perfil plano', onSelect: () => go('ajustes') },
    { id: 'kit', label: 'UX Kit', group: 'Telas', icon: <LayoutGrid size={16} />, keywords: 'componentes', onSelect: () => go('kit') },
    ...THEMES.map((th) => ({ id: `tema-${th.id}`, label: `Tema ${th.label}`, group: 'Aparência', icon: <Palette size={16} />, keywords: 'cor', onSelect: () => setTheme(th.id) })),
    { id: 'claro', label: 'Modo claro', group: 'Aparência', icon: <Sun size={16} />, onSelect: () => setMode('light') },
    { id: 'escuro', label: 'Modo escuro', group: 'Aparência', icon: <Moon size={16} />, keywords: 'noite dark', onSelect: () => setMode('dark') },
    { id: 'sair', label: 'Sair', group: 'Conta', icon: <LogOut size={16} />, onSelect: leave },
  ]

  if (route === 'entrar') return <Login />

  return (
    <div className="app">
      <CommandPalette open={palette} onClose={() => setPalette(false)} commands={commands} />
      <header className="app-top">
        <div className="app-left">
          <a className="app-brand" href="#/voos">
            <Logo />
            <span>Rota</span>
          </a>
          <Button variant={route === 'kit' ? 'primary' : 'soft'} size="sm" icon={<LayoutGrid size={15} />} onClick={() => go('kit')}>
            UX Kit
          </Button>
        </div>
        <NavTabs items={TABS} value={route as (typeof TABS)[number]['id']} onChange={go} />
        <div className="app-user">
          <Clock />
          <Tooltip label="Buscar, Ctrl K" placement="bottom">
            <IconButton aria-label="Buscar telas e ações" onClick={() => setPalette(true)}>
              <Search size={18} />
            </IconButton>
          </Tooltip>
          <Popover
            width={340}
            trigger={
              <IconButton dot={!seen} aria-label="Avisos" onClick={() => setSeen(true)}>
                <Bell size={18} />
              </IconButton>
            }
          >
            {(close) => (
              <div className="app-notices">
                <div className="app-notices__head">
                  <b>Avisos</b>
                  <small>{NOTICES.length} novos</small>
                </div>
                <Timeline items={NOTICES} />
                <Button
                  variant="soft"
                  size="sm"
                  block
                  onClick={() => {
                    close()
                    go('ajustes')
                  }}
                >
                  Ajustar avisos
                </Button>
              </div>
            )}
          </Popover>
          <Menu
            header={
              <div className="app-menu-me">
                <b>{USER.name}</b>
                <small>lia.monteiro@rota.example</small>
              </div>
            }
            trigger={
              <button type="button" className="app-userbtn" aria-label="Menu da conta">
                <Avatar name={USER.name} size={40} />
                <span className="app-user__text">
                  <b>{USER.name}</b>
                  <span>{USER.role}</span>
                </span>
                <ChevronDown size={15} />
              </button>
            }
            items={[
              { id: 'ajustes', label: 'Ajustes', icon: <Gear size={16} />, onSelect: () => go('ajustes') },
              { id: 'equipe', label: 'Equipe', icon: <Users size={16} />, onSelect: () => go('equipe') },
              { id: 'kit', label: 'UX Kit', icon: <LayoutGrid size={16} />, onSelect: () => go('kit') },
              { id: 'sair', label: 'Sair', icon: <LogOut size={16} />, danger: true, divider: true, onSelect: leave },
            ]}
          />
        </div>
      </header>

      {hero ? (
        <>
          <section className="app-hero" key={route}>
            <div>
              <p className="app-hero__date">{today.charAt(0).toUpperCase() + today.slice(1)}, base São Paulo</p>
              <h1>{hero.title}</h1>
              <p className="app-hero__sub">{hero.sub}</p>
            </div>
            <div className="app-hero__counters">
              {hero.counters.map((c) => (
                <FlipCounter key={c.label} {...c} />
              ))}
            </div>
          </section>

          <SearchBar
            count={hero.count}
            action={
              <Button icon={<Search size={17} />}>Buscar</Button>
            }
          >
            <Field icon={<PlaneTakeoff size={19} />} label="De" value="Qualquer base" chevron />
            <SwapButton />
            <Field icon={<PlaneLanding size={19} />} label="Para" value="Todos os destinos" chevron />
            <Field icon={<CalendarDays size={19} />} label="Datas" value="28 nov a 4 dez" />
            <Field icon={<Armchair size={19} />} label="Cabine" value="Todas as cabines" />
          </SearchBar>

          <main className="app-main" key={`m-${route}`}>
            {route === 'voos' && <Flights />}
            {route === 'reservas' && <Bookings />}
            {route === 'hoteis' && <Hotels />}
            {route === 'receita' && <Revenue />}
          </main>
        </>
      ) : route === 'kit' ? (
        <KitPage />
      ) : (
        <main className="app-main app-main--page" key={route}>
          {route === 'equipe' && <Team />}
          {route === 'tarefas' && <Tasks />}
          {route === 'ajustes' && <Settings />}
        </main>
      )}
    </div>
  )
}
