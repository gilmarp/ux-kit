import { useState } from 'react'
import { Bell, CreditCard, Eye, EyeOff, FileText, HelpCircle, Inbox, Laptop, Lock, Mail, Palette, Phone, ShieldCheck, Smartphone, UserRound } from 'lucide-react'
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  BarChart,
  Button,
  Card,
  Checkbox,
  Chip,
  DatePicker,
  Divider,
  Donut,
  EmptyState,
  FileDrop,
  Input,
  Kbd,
  Legend,
  List,
  ListItem,
  Modal,
  PageHeader,
  ProgressBar,
  RadioGroup,
  Select,
  Sidebar,
  Slider,
  Switch,
  ModeSwitch,
  ThemePicker,
  Textarea,
  useToast,
} from '../kit'
import { USER } from './data'
import { FAQ, PLANS, SESSIONS, STORAGE, USAGE } from './people'
import { LANG, changeLang, tr } from './lang'

type Section = 'profile' | 'notifications' | 'plan' | 'security' | 'appearance' | 'help'
type Plan = (typeof PLANS)[number]['value']

const TITLES: Record<Section, string> = { profile: tr('Profile', 'Perfil'), notifications: tr('Notifications', 'Notificações'), plan: tr('Plan and usage', 'Plano e uso'), security: tr('Security', 'Segurança'), appearance: tr('Appearance', 'Aparência'), help: tr('Help', 'Ajuda') }

export function Settings() {
  const [section, setSection] = useState<Section>('profile')

  return (
    <div className="pg-stack">
      <PageHeader
        crumbs={[{ label: tr('Home', 'Início'), href: '#/flights' }, { label: tr('Settings', 'Ajustes'), href: '#/settings' }, { label: TITLES[section] }]}
        title={tr('Settings', 'Ajustes')}
        subtitle={tr('Your account, the notifications you get and the company plan.', 'Sua conta, os avisos que você recebe e o plano da empresa.')}
      />
      <div className="settings">
        <Sidebar<Section>
          value={section}
          onChange={setSection}
          header={
            <div className="settings__me">
              <Avatar name={USER.name} size={42} />
              <div>
                <b>{USER.name}</b>
                <small>{USER.role}</small>
              </div>
            </div>
          }
          groups={[
            {
              title: tr('Account', 'Conta'),
              items: [
                { id: 'profile', label: tr('Profile', 'Perfil'), icon: <UserRound size={17} /> },
                { id: 'notifications', label: tr('Notifications', 'Notificações'), icon: <Bell size={17} />, badge: 3 },
                { id: 'security', label: tr('Security', 'Segurança'), icon: <Lock size={17} /> },
                { id: 'appearance', label: tr('Appearance', 'Aparência'), icon: <Palette size={17} /> },
              ],
            },
            {
              title: tr('Company', 'Empresa'),
              items: [
                { id: 'plan', label: tr('Plan and usage', 'Plano e uso'), icon: <CreditCard size={17} /> },
                { id: 'help', label: tr('Help', 'Ajuda'), icon: <HelpCircle size={17} /> },
              ],
            },
          ]}
          footer={<small>Rota 2.4, Brisa UX Kit 0.2</small>}
        />
        <div className="pg-stack" key={section}>
          {section === 'profile' && <Profile />}
          {section === 'notifications' && <Notifications />}
          {section === 'plan' && <PlanUsage />}
          {section === 'security' && <Security />}
          {section === 'appearance' && (
            <Card title={tr('Color theme', 'Tema de cores')} subtitle={tr('Works right away and is saved in this browser', 'Vale na hora e fica guardado neste navegador')}>
              <ThemePicker />
              <div className="theme-mode">
                <div>
                  <b>{tr('Mode', 'Modo')}</b>
                  <small>{tr('In System, it follows the device', 'No automático, segue o sistema do aparelho')}</small>
                </div>
                <ModeSwitch />
              </div>
            </Card>
          )}
          {section === 'help' && <Help />}
        </div>
      </div>
    </div>
  )
}

/** Save buttons with a fake loading. */
function SaveBar({ what }: { what: string }) {
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const save = () => {
    setSaving(true)
    window.setTimeout(() => {
      setSaving(false)
      toast({ title: tr(`${what} saved`, `${what} salvo`), text: tr('The changes are already on in your account.', 'As mudanças já valem para a sua conta.') })
    }, 900)
  }
  return (
    <div className="form__actions">
      <Button variant="ghost" onClick={() => toast({ title: tr('Changes discarded', 'Mudanças descartadas'), tone: 'info' })}>
        {tr('Discard', 'Descartar')}
      </Button>
      <Button variant="primary" loading={saving} onClick={save}>
        {saving ? tr('Saving', 'Salvando') : tr('Save', 'Salvar')}
      </Button>
    </div>
  )
}

function Profile() {
  const [name, setName] = useState(USER.name)
  const [email, setEmail] = useState('lia.monteiro@rota.example')
  const [phone, setPhone] = useState('(11) 5550-0142')
  const [zone, setZone] = useState<'sp' | 'rec' | 'lis'>('sp')
  const [since, setSince] = useState<Date | null>(new Date(2021, 2, 3))
  const [bio, setBio] = useState(tr('I take care of the São Paulo network and of the delays in the morning shift.', 'Cuido da malha de São Paulo e dos atrasos do turno da manhã.'))
  const [file, setFile] = useState<string | null>(null)

  return (
    <Card title={tr('Profile', 'Perfil')} subtitle={tr('How the rest of the team sees you', 'Como você aparece para o resto da equipe')}>
      <div className="form">
        <div className="profile__photo">
          <Avatar name={name || USER.name} size={84} />
          <div>
            <FileDrop title={tr('Drop a photo or click to choose', 'Arraste uma foto ou clique para escolher')} hint={tr('PNG or JPG, up to 2 MB', 'PNG ou JPG, até 2 MB')} accept="image/*" onFiles={(f) => setFile(f[0].name)} />
            {file && (
              <div className="chips" style={{ marginTop: 10 }}>
                <Chip icon={<FileText size={14} />} onRemove={() => setFile(null)}>
                  {file}
                </Chip>
              </div>
            )}
          </div>
        </div>
        <Divider />
        <div className="form__row">
          <Input label={tr('Name', 'Nome')} value={name} onChange={(e) => setName(e.target.value)} error={name.trim().length < 3 && tr('Write the full name', 'Escreva o nome completo')} />
          <Input label="E-mail" type="email" icon={<Mail size={16} />} value={email} onChange={(e) => setEmail(e.target.value)} hint={tr('Used to sign in and get notifications', 'Usado para entrar e receber avisos')} />
        </div>
        <div className="form__row">
          <Input label={tr('Phone', 'Telefone')} optional icon={<Phone size={16} />} value={phone} onChange={(e) => setPhone(e.target.value)} />
          <DatePicker label={tr('In the company since', 'Na empresa desde')} value={since} onChange={setSince} />
        </div>
        <div className="form__row">
          <Select
            label={tr('Language', 'Idioma')}
            value={LANG}
            onChange={changeLang}
            options={[
              { value: 'en', label: 'English' },
              { value: 'pt', label: 'Português do Brasil' },
            ]}
          />
          <Select
            label={tr('Time zone', 'Fuso horário')}
            value={zone}
            onChange={setZone}
            options={[
              { value: 'sp', label: 'São Paulo', hint: 'GMT-3' },
              { value: 'rec', label: 'Recife', hint: 'GMT-3' },
              { value: 'lis', label: tr('Lisbon', 'Lisboa'), hint: 'GMT+0' },
            ]}
          />
        </div>
        <Textarea label={tr('About you', 'Sobre você')} optional rows={3} value={bio} onChange={(e) => setBio(e.target.value)} hint={tr(`${bio.length} of 160 characters`, `${bio.length} de 160 letras`)} maxLength={160} />
        <Input label={tr('Employee ID', 'Matrícula')} value="RT-00412" disabled hint={tr('Only HR changes this field', 'Só o RH muda esse campo')} readOnly />
        <SaveBar what={tr('Profile', 'Perfil')} />
      </div>
    </Card>
  )
}

function Notifications() {
  const [flags, setFlags] = useState({ delay: true, group: true, revenue: false, digest: true })
  const [channels, setChannels] = useState({ email: true, push: true, sms: false })
  const [minutes, setMinutes] = useState(20)
  const [digest, setDigest] = useState<'day' | 'week' | 'never'>('day')
  const flag = (k: keyof typeof flags) => (v: boolean) => setFlags((f) => ({ ...f, [k]: v }))
  const channel = (k: keyof typeof channels) => (v: boolean) => setChannels((c) => ({ ...c, [k]: v }))

  return (
    <>
      <Card title={tr('What to notify', 'O que avisar')} subtitle={tr('Choose the notifications you get', 'Escolha os avisos que chegam para você')}>
        <div className="switches">
          <Switch label={tr('Delays and cancellations', 'Atrasos e cancelamentos')} hint={tr('Flights of the bases you follow', 'Voos das bases que você acompanha')} checked={flags.delay} onChange={flag('delay')} />
          <Switch label={tr('Group bookings', 'Reservas em grupo')} hint={tr('Requests with more than 10 people', 'Pedidos com mais de 10 pessoas')} checked={flags.group} onChange={flag('group')} />
          <Switch label={tr('Revenue goals', 'Metas de receita')} hint={tr('When a route goes over or under the goal', 'Quando uma rota passa ou fica abaixo da meta')} checked={flags.revenue} onChange={flag('revenue')} />
          <Switch label={tr('Rota news', 'Novidades do Rota')} hint={tr('One notification a month at most', 'No máximo um aviso por mês')} checked={flags.digest} onChange={flag('digest')} />
        </div>
        <div style={{ marginTop: 22 }}>
          <Slider label={tr('Notify delays over', 'Avisar atrasos acima de')} value={minutes} onChange={setMinutes} min={5} max={90} step={5} format={(v) => `${v} min`} />
        </div>
      </Card>
      <Card title={tr('Where to notify', 'Por onde avisar')} subtitle={tr('You can turn on more than one channel', 'Você pode ligar mais de um canal')}>
        <div className="form">
          <div className="checks">
            <Checkbox label="E-mail" hint="lia.monteiro@rota.example" checked={channels.email} onChange={channel('email')} />
            <Checkbox label={tr('Phone notification', 'Aviso no celular')} hint={tr('Rota app for iPhone and Android', 'App Rota para iPhone e Android')} checked={channels.push} onChange={channel('push')} />
            <Checkbox label="SMS" hint={tr('Only for delays over 1 hour', 'Só para atrasos acima de 1 hora')} checked={channels.sms} onChange={channel('sms')} />
            <Checkbox label={tr('Tower radio', 'Rádio da torre')} hint={tr('Available in the Network plan', 'Disponível no plano Rede')} checked={false} onChange={() => {}} disabled />
          </div>
          <Divider label={tr('Summary', 'Resumo')} />
          <RadioGroup
            label={tr('Summary', 'Resumo')}
            value={digest}
            onChange={setDigest}
            options={[
              { value: 'day', label: tr('Every day at 7:00', 'Todo dia às 7h'), hint: tr('What changed in the last 24 hours', 'O que mudou nas últimas 24 horas') },
              { value: 'week', label: tr('Every Monday', 'Toda segunda'), hint: tr('The numbers of last week', 'Os números da semana passada') },
              { value: 'never', label: tr('Do not send a summary', 'Não mandar resumo') },
            ]}
          />
          <SaveBar what={tr('Notifications', 'Avisos')} />
        </div>
      </Card>
    </>
  )
}

function PlanUsage() {
  const toast = useToast()
  const [plan, setPlan] = useState<Plan>('team')
  const [yearly, setYearly] = useState(false)
  const [note, setNote] = useState(true)

  return (
    <>
      {note && (
        <Alert
          tone="warning"
          title={tr('34 of 40 seats used', '34 de 40 lugares usados')}
          onClose={() => setNote(false)}
          action={
            <Button size="sm" variant="dark" onClick={() => setPlan('network')}>
              {tr('See the Network plan', 'Ver plano Rede')}
            </Button>
          }
        >
          {tr('6 seats left until the limit of the Team plan.', 'Faltam 6 lugares para o limite do plano Equipe.')}
        </Alert>
      )}
      <Card
        title={tr('Plan', 'Plano')}
        subtitle={tr('Charged to the card ending in 4410', 'Cobrança no cartão final 4410')}
        action={<Switch label={tr('Pay by year, 2 months free', 'Pagar por ano, 2 meses grátis')} checked={yearly} onChange={setYearly} />}
      >
        <RadioGroup<Plan>
          label={tr('Plan', 'Plano')}
          variant="cards"
          value={plan}
          onChange={setPlan}
          options={PLANS.map((p) => ({ value: p.value, label: p.label, hint: p.hint, extra: yearly ? `${p.price} x 10` : tr(`${p.price}/month`, `${p.price}/mês`) }))}
        />
        <div className="form__actions" style={{ marginTop: 18 }}>
          <Button
            variant="primary"
            disabled={plan === 'team'}
            onClick={() => toast({ title: tr('Plan changed', 'Plano alterado'), text: tr(`You are now on ${PLANS.find((p) => p.value === plan)?.label}.`, `Agora você está no ${PLANS.find((p) => p.value === plan)?.label}.`) })}
          >
            {plan === 'team' ? tr('Current plan', 'Plano atual') : tr('Change plan', 'Trocar de plano')}
          </Button>
        </div>
      </Card>
      <div className="settings__two">
        <Card title={tr('Queries per month', 'Consultas por mês')} subtitle={tr('In thousands, limit of 80', 'Em milhares, limite de 80')}>
          <BarChart data={USAGE} max={80} highlight={USAGE.length - 1} format={(v) => `${v}k`} />
          <div className="usage">
            <div>
              <span>{tr('Seats', 'Lugares')}</span>
              <b>{tr('34 of 40', '34 de 40')}</b>
            </div>
            <ProgressBar value={85} tone="amber" />
            <div>
              <span>Bases</span>
              <b>{tr('4 of 4', '4 de 4')}</b>
            </div>
            <ProgressBar value={100} />
          </div>
        </Card>
        <Card title={tr('Files', 'Arquivos')} subtitle={tr('18.4 GB of 50 GB', '18,4 GB de 50 GB')}>
          <div className="storage">
            <Donut slices={STORAGE} label={tr('Used', 'Usado')} value="37%" />
            <div className="storage__legend">
              {STORAGE.map((s) => (
                <div key={s.label}>
                  <Legend color={s.color} label={s.label} />
                  <b>{s.value}%</b>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}

function Security() {
  const toast = useToast()
  const [show, setShow] = useState(false)
  const [pass, setPass] = useState('')
  const [again, setAgain] = useState('')
  const [twoStep, setTwoStep] = useState(true)
  const [sessions, setSessions] = useState(SESSIONS)
  const [closing, setClosing] = useState(false)
  const strength = Math.min(100, pass.length * 9 + (/\d/.test(pass) ? 14 : 0) + (/[^\w]/.test(pass) ? 14 : 0))

  const eye = (
    <button type="button" className="bz-input__btn" aria-label={show ? tr('Hide password', 'Esconder senha') : tr('Show password', 'Mostrar senha')} onClick={() => setShow((s) => !s)}>
      {show ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  )

  return (
    <>
      <Card title={tr('Password', 'Senha')} subtitle={tr('Change it every 6 months', 'Troque a cada 6 meses')}>
        <div className="form">
          <div className="form__row">
            <Input label={tr('New password', 'Senha nova')} type={show ? 'text' : 'password'} autoComplete="new-password" icon={<Lock size={16} />} trailing={eye} value={pass} onChange={(e) => setPass(e.target.value)} />
            <Input
              label={tr('Repeat the password', 'Repita a senha')}
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              icon={<Lock size={16} />}
              value={again}
              onChange={(e) => setAgain(e.target.value)}
              error={again.length > 0 && again !== pass && tr('The two passwords are different', 'As duas senhas estão diferentes')}
            />
          </div>
          {pass && (
            <div className="strength">
              <ProgressBar value={strength} tone={strength < 60 ? 'amber' : undefined} />
              <small>{strength < 40 ? tr('Weak password', 'Senha fraca') : strength < 60 ? tr('Medium password', 'Senha média') : tr('Strong password', 'Senha forte')}</small>
            </div>
          )}
          <div className="form__actions">
            <Button
              variant="primary"
              disabled={pass.length < 8 || pass !== again}
              onClick={() => {
                setPass('')
                setAgain('')
                toast({ title: tr('Password changed', 'Senha trocada'), text: tr('Use the new password the next time you sign in.', 'Use a senha nova na próxima entrada.') })
              }}
            >
              {tr('Change password', 'Trocar senha')}
            </Button>
          </div>
        </div>
      </Card>
      <Card
        title={tr('Two step sign in', 'Entrada em duas etapas')}
        subtitle={tr('A code on the phone on top of the password', 'Um código no celular além da senha')}
        action={<Switch checked={twoStep} onChange={setTwoStep} aria-label={tr('Two step sign in', 'Entrada em duas etapas')} />}
      >
        {twoStep ? (
          <Alert tone="success" title={tr('Your account is protected', 'Sua conta está protegida')}>
            {tr('We ask for the code every 30 days or on a new device.', 'Pedimos o código a cada 30 dias ou em um aparelho novo.')}
          </Alert>
        ) : (
          <Alert tone="error" title={tr('Your account has only the password', 'Sua conta está só com a senha')}>
            {tr('Turn on the two steps to keep other people out.', 'Ligue as duas etapas para evitar acessos de outras pessoas.')}
          </Alert>
        )}
      </Card>
      <Card title={tr('Connected devices', 'Aparelhos conectados')} subtitle={tr(`${sessions.length} signed in to your account`, `${sessions.length} com a sua conta aberta`)}>
        <List>
          {sessions.map((s) => (
            <ListItem
              key={s.id}
              leading={<span className="device">{s.device.startsWith('iPhone') ? <Smartphone size={18} /> : <Laptop size={18} />}</span>}
              title={s.device}
              text={s.place}
              trailing={
                s.current ? (
                  <Badge dot>{tr('This device', 'Este aparelho')}</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSessions((l) => l.filter((x) => x.id !== s.id))
                      toast({ title: tr('Session closed', 'Sessão encerrada'), text: s.device, tone: 'info' })
                    }}
                  >
                    {tr('Close', 'Encerrar')}
                  </Button>
                )
              }
            />
          ))}
        </List>
      </Card>
      <Card title={tr('Close account', 'Encerrar conta')} subtitle={tr('Deletes your access and removes you from all the bases', 'Apaga seu acesso e tira você de todas as bases')}>
        <Button variant="danger" onClick={() => setClosing(true)}>
          {tr('Close my account', 'Encerrar minha conta')}
        </Button>
      </Card>
      <Modal
        size="sm"
        open={closing}
        onClose={() => setClosing(false)}
        title={tr('Close the account?', 'Encerrar a conta?')}
        subtitle={tr('This cannot be undone. This is an example app, so nothing is really deleted.', 'Isso não tem volta. Este é um app de exemplo, então nada é apagado de verdade.')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setClosing(false)}>
              {tr('Back', 'Voltar')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setClosing(false)
                toast({ title: tr('Request received', 'Pedido registrado'), text: tr('Nothing was deleted, it is only an example.', 'Nada foi apagado, é só um exemplo.'), tone: 'warning' })
              }}
            >
              {tr('Close', 'Encerrar')}
            </Button>
          </>
        }
      />
    </>
  )
}

function Help() {
  return (
    <>
      <Card title={tr('Common questions', 'Perguntas comuns')} subtitle={tr('What the team asks the most', 'O que a equipe mais pergunta')}>
        <Accordion items={FAQ} defaultOpen={['f1']} />
      </Card>
      <div className="settings__two">
        <Card title={tr('Shortcuts', 'Atalhos')} subtitle={tr('They work on any screen', 'Funcionam em qualquer tela')}>
          <List>
            <ListItem title={tr('Search everything', 'Buscar em tudo')} trailing={<><Kbd>⌘</Kbd><Kbd>K</Kbd></>} />
            <ListItem title={tr('New task', 'Nova tarefa')} trailing={<Kbd>N</Kbd>} />
            <ListItem title={tr('Go to Flights', 'Ir para Voos')} trailing={<><Kbd>G</Kbd><Kbd>{tr('F', 'V')}</Kbd></>} />
            <ListItem title={tr('Close window', 'Fechar janela')} trailing={<Kbd>Esc</Kbd>} />
          </List>
        </Card>
        <Card title={tr('Tickets', 'Chamados')} subtitle={tr('Your support requests', 'Seus pedidos ao suporte')}>
          <EmptyState
            icon={<Inbox size={24} />}
            title={tr('No open tickets', 'Nenhum chamado aberto')}
            text={tr('When you talk to support, the conversation shows here.', 'Quando você falar com o suporte, a conversa aparece aqui.')}
            action={
              <Button variant="soft" size="sm" icon={<ShieldCheck size={15} />}>
                {tr('Open a ticket', 'Abrir chamado')}
              </Button>
            }
          />
        </Card>
      </div>
    </>
  )
}
