import { useEffect, useState, type ReactNode } from 'react'
import { Armchair, Bell, CalendarDays, ChevronDown, Hotel, KanbanSquare, Languages, LayoutGrid, LogOut, Moon, Palette, Plane, PlaneLanding, PlaneTakeoff, Search, Settings as Gear, Ticket, Sun, TrendingUp, Users } from 'lucide-react'
import {
  AppShell,
  Avatar,
  Button,
  CommandPalette,
  ConfirmProvider,
  Field,
  FlipCounter,
  IconButton,
  Menu,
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
import { LANG, LOCALE, changeLang, tr } from './lang'

type Route = PageId | 'team' | 'tasks' | 'settings' | 'login' | 'kit'
const PAGES: Route[] = ['flights', 'bookings', 'hotels', 'revenue', 'team', 'tasks', 'settings', 'login', 'kit']
const isPanel = (r: Route): r is PageId => r in HERO

const TABS: { id: Route; label: string; icon: ReactNode }[] = [
  { id: 'flights', label: tr('Flights', 'Voos'), icon: <Plane size={16} /> },
  { id: 'bookings', label: tr('Bookings', 'Reservas'), icon: <Ticket size={16} /> },
  { id: 'hotels', label: tr('Hotels', 'Hotéis'), icon: <Hotel size={16} /> },
  { id: 'revenue', label: tr('Revenue', 'Receita'), icon: <TrendingUp size={16} /> },
  { id: 'team', label: tr('Team', 'Equipe'), icon: <Users size={16} /> },
  { id: 'tasks', label: tr('Tasks', 'Tarefas'), icon: <KanbanSquare size={16} /> },
]

function readHash(): Route {
  const h = window.location.hash.replace('#/', '') as Route
  return PAGES.includes(h) ? h : 'flights'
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
      <b>{now.toLocaleTimeString(LOCALE, { timeZone: 'America/Sao_Paulo', hourCycle: 'h23' })}</b>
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

  const today = new Date().toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })
  const hero = isPanel(route) ? HERO[route] : null
  const [seen, setSeen] = useState(false)
  const confirm = useConfirm()
  const [palette, setPalette] = useState(false)
  useHotkey('mod+k', () => setPalette((p) => !p))

  const leave = async () => {
    if (await confirm({ title: tr('Sign out of Rota?', 'Sair do Rota?'), text: tr('You will need to sign in again to see the network.', 'Você vai precisar entrar de novo para ver a malha.'), confirmLabel: tr('Sign out', 'Sair'), danger: true })) go('login')
  }
  const commands: Command[] = [
    ...TABS.map((tab) => ({ id: tab.id, label: tab.label, group: tr('Screens', 'Telas'), icon: tab.icon, onSelect: () => go(tab.id) })),
    { id: 'settings', label: tr('Settings', 'Ajustes'), group: tr('Screens', 'Telas'), icon: <Gear size={16} />, keywords: tr('account profile plan', 'conta perfil plano'), onSelect: () => go('settings') },
    { id: 'kit', label: 'UX Kit', group: tr('Screens', 'Telas'), icon: <LayoutGrid size={16} />, keywords: tr('components', 'componentes'), onSelect: () => go('kit') },
    ...THEMES.map((th) => ({ id: `theme-${th.id}`, label: tr(`${th.label} theme`, `Tema ${th.label}`), group: tr('Appearance', 'Aparência'), icon: <Palette size={16} />, keywords: tr('color', 'cor'), onSelect: () => setTheme(th.id) })),
    { id: 'light', label: tr('Light mode', 'Modo claro'), group: tr('Appearance', 'Aparência'), icon: <Sun size={16} />, onSelect: () => setMode('light') },
    { id: 'dark', label: tr('Dark mode', 'Modo escuro'), group: tr('Appearance', 'Aparência'), icon: <Moon size={16} />, keywords: tr('night', 'noite dark'), onSelect: () => setMode('dark') },
    { id: 'signout', label: tr('Sign out', 'Sair'), group: tr('Account', 'Conta'), icon: <LogOut size={16} />, onSelect: leave },
  ]

  if (route === 'login') return <Login />

  return (
    <AppShell
      scroll="page"
      notch
      brand={
        <div className="app-left">
          <a className="app-brand" href="#/flights">
            <Logo />
            <span>Rota</span>
          </a>
          <Button variant={route === 'kit' ? 'primary' : 'soft'} size="sm" icon={<LayoutGrid size={15} />} onClick={() => go('kit')}>
            UX Kit
          </Button>
        </div>
      }
      groups={[{ items: TABS }]}
      value={route}
      onChange={go}
      topbar={
        <div className="app-user">
          <Clock />
          <Tooltip label={tr('Search, Ctrl K', 'Buscar, Ctrl K')} placement="bottom">
            <IconButton aria-label={tr('Search screens and actions', 'Buscar telas e ações')} onClick={() => setPalette(true)}>
              <Search size={18} />
            </IconButton>
          </Tooltip>
          <Popover
            width={340}
            trigger={
              <IconButton dot={!seen} aria-label={tr('Notifications', 'Avisos')} onClick={() => setSeen(true)}>
                <Bell size={18} />
              </IconButton>
            }
          >
            {(close) => (
              <div className="app-notices">
                <div className="app-notices__head">
                  <b>{tr('Notifications', 'Avisos')}</b>
                  <small>{NOTICES.length} {tr('new', 'novos')}</small>
                </div>
                <Timeline items={NOTICES} />
                <Button
                  variant="soft"
                  size="sm"
                  block
                  onClick={() => {
                    close()
                    go('settings')
                  }}
                >
                  {tr('Notification settings', 'Ajustar avisos')}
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
              <button type="button" className="app-userbtn" aria-label={tr('Account menu', 'Menu da conta')}>
                <Avatar name={USER.name} size={40} />
                <span className="app-user__text">
                  <b>{USER.name}</b>
                  <span>{USER.role}</span>
                </span>
                <ChevronDown size={15} />
              </button>
            }
            items={[
              { id: 'settings', label: tr('Settings', 'Ajustes'), icon: <Gear size={16} />, onSelect: () => go('settings') },
              { id: 'team', label: tr('Team', 'Equipe'), icon: <Users size={16} />, onSelect: () => go('team') },
              { id: 'kit', label: 'UX Kit', icon: <LayoutGrid size={16} />, onSelect: () => go('kit') },
              { id: 'lang', label: LANG === 'en' ? 'Português' : 'English', icon: <Languages size={16} />, onSelect: () => changeLang(LANG === 'en' ? 'pt' : 'en') },
              { id: 'signout', label: tr('Sign out', 'Sair'), icon: <LogOut size={16} />, danger: true, divider: true, onSelect: leave },
            ]}
          />
        </div>
      }
    >
      <CommandPalette open={palette} onClose={() => setPalette(false)} commands={commands} />
      {hero ? (
        <>
          <section className="app-hero" key={route}>
            <div>
              <p className="app-hero__date">{today.charAt(0).toUpperCase() + today.slice(1)}{tr(', São Paulo base', ', base São Paulo')}</p>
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
              <Button icon={<Search size={17} />}>{tr('Search', 'Buscar')}</Button>
            }
          >
            <Field icon={<PlaneTakeoff size={19} />} label={tr('From', 'De')} value={tr('Any base', 'Qualquer base')} chevron />
            <SwapButton />
            <Field icon={<PlaneLanding size={19} />} label={tr('To', 'Para')} value={tr('All destinations', 'Todos os destinos')} chevron />
            <Field icon={<CalendarDays size={19} />} label={tr('Dates', 'Datas')} value={tr('Nov 28 to Dec 4', '28 nov a 4 dez')} />
            <Field icon={<Armchair size={19} />} label={tr('Cabin', 'Cabine')} value={tr('All cabins', 'Todas as cabines')} />
          </SearchBar>

          <div className="app-main" key={`m-${route}`}>
            {route === 'flights' && <Flights />}
            {route === 'bookings' && <Bookings />}
            {route === 'hotels' && <Hotels />}
            {route === 'revenue' && <Revenue />}
          </div>
        </>
      ) : route === 'kit' ? (
        <KitPage />
      ) : (
        <div className="app-main app-main--page" key={route}>
          {route === 'team' && <Team />}
          {route === 'tasks' && <Tasks />}
          {route === 'settings' && <Settings />}
        </div>
      )}
    </AppShell>
  )
}
