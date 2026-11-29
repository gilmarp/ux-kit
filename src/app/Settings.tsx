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

type Section = 'perfil' | 'avisos' | 'plano' | 'seguranca' | 'aparencia' | 'ajuda'
type Plan = (typeof PLANS)[number]['value']

const TITLES: Record<Section, string> = { perfil: 'Perfil', avisos: 'Notificações', plano: 'Plano e uso', seguranca: 'Segurança', aparencia: 'Aparência', ajuda: 'Ajuda' }

export function Settings() {
  const [section, setSection] = useState<Section>('perfil')

  return (
    <div className="pg-stack">
      <PageHeader
        crumbs={[{ label: 'Início', href: '#/voos' }, { label: 'Ajustes', href: '#/ajustes' }, { label: TITLES[section] }]}
        title="Ajustes"
        subtitle="Sua conta, os avisos que você recebe e o plano da empresa."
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
              title: 'Conta',
              items: [
                { id: 'perfil', label: 'Perfil', icon: <UserRound size={17} /> },
                { id: 'avisos', label: 'Notificações', icon: <Bell size={17} />, badge: 3 },
                { id: 'seguranca', label: 'Segurança', icon: <Lock size={17} /> },
                { id: 'aparencia', label: 'Aparência', icon: <Palette size={17} /> },
              ],
            },
            {
              title: 'Empresa',
              items: [
                { id: 'plano', label: 'Plano e uso', icon: <CreditCard size={17} /> },
                { id: 'ajuda', label: 'Ajuda', icon: <HelpCircle size={17} /> },
              ],
            },
          ]}
          footer={<small>Rota 2.4, Brisa UX Kit 0.2</small>}
        />
        <div className="pg-stack" key={section}>
          {section === 'perfil' && <Profile />}
          {section === 'avisos' && <Notifications />}
          {section === 'plano' && <PlanUsage />}
          {section === 'seguranca' && <Security />}
          {section === 'aparencia' && (
            <Card title="Tema de cores" subtitle="Vale na hora e fica guardado neste navegador">
              <ThemePicker />
              <div className="theme-mode">
                <div>
                  <b>Modo</b>
                  <small>No automático, segue o sistema do aparelho</small>
                </div>
                <ModeSwitch />
              </div>
            </Card>
          )}
          {section === 'ajuda' && <Help />}
        </div>
      </div>
    </div>
  )
}

/** Botões de salvar com um carregando de mentira. */
function SaveBar({ what }: { what: string }) {
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const save = () => {
    setSaving(true)
    window.setTimeout(() => {
      setSaving(false)
      toast({ title: `${what} salvo`, text: 'As mudanças já valem para a sua conta.' })
    }, 900)
  }
  return (
    <div className="form__actions">
      <Button variant="ghost" onClick={() => toast({ title: 'Mudanças descartadas', tone: 'info' })}>
        Descartar
      </Button>
      <Button variant="primary" loading={saving} onClick={save}>
        {saving ? 'Salvando' : 'Salvar'}
      </Button>
    </div>
  )
}

function Profile() {
  const [name, setName] = useState(USER.name)
  const [email, setEmail] = useState('lia.monteiro@rota.example')
  const [phone, setPhone] = useState('(11) 5550-0142')
  const [lang, setLang] = useState<'pt' | 'en' | 'es'>('pt')
  const [zone, setZone] = useState<'sp' | 'rec' | 'lis'>('sp')
  const [since, setSince] = useState<Date | null>(new Date(2021, 2, 3))
  const [bio, setBio] = useState('Cuido da malha de São Paulo e dos atrasos do turno da manhã.')
  const [file, setFile] = useState<string | null>(null)

  return (
    <Card title="Perfil" subtitle="Como você aparece para o resto da equipe">
      <div className="form">
        <div className="profile__photo">
          <Avatar name={name || USER.name} size={84} />
          <div>
            <FileDrop title="Arraste uma foto ou clique para escolher" hint="PNG ou JPG, até 2 MB" accept="image/*" onFiles={(f) => setFile(f[0].name)} />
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
          <Input label="Nome" value={name} onChange={(e) => setName(e.target.value)} error={name.trim().length < 3 && 'Escreva o nome completo'} />
          <Input label="E-mail" type="email" icon={<Mail size={16} />} value={email} onChange={(e) => setEmail(e.target.value)} hint="Usado para entrar e receber avisos" />
        </div>
        <div className="form__row">
          <Input label="Telefone" optional icon={<Phone size={16} />} value={phone} onChange={(e) => setPhone(e.target.value)} />
          <DatePicker label="Na empresa desde" value={since} onChange={setSince} />
        </div>
        <div className="form__row">
          <Select
            label="Idioma"
            value={lang}
            onChange={setLang}
            options={[
              { value: 'pt', label: 'Português do Brasil' },
              { value: 'en', label: 'Inglês' },
              { value: 'es', label: 'Espanhol' },
            ]}
          />
          <Select
            label="Fuso horário"
            value={zone}
            onChange={setZone}
            options={[
              { value: 'sp', label: 'São Paulo', hint: 'GMT-3' },
              { value: 'rec', label: 'Recife', hint: 'GMT-3' },
              { value: 'lis', label: 'Lisboa', hint: 'GMT+0' },
            ]}
          />
        </div>
        <Textarea label="Sobre você" optional rows={3} value={bio} onChange={(e) => setBio(e.target.value)} hint={`${bio.length} de 160 letras`} maxLength={160} />
        <Input label="Matrícula" value="RT-00412" disabled hint="Só o RH muda esse campo" readOnly />
        <SaveBar what="Perfil" />
      </div>
    </Card>
  )
}

function Notifications() {
  const [flags, setFlags] = useState({ atraso: true, grupo: true, receita: false, resumo: true })
  const [channels, setChannels] = useState({ email: true, push: true, sms: false })
  const [minutes, setMinutes] = useState(20)
  const [digest, setDigest] = useState<'dia' | 'semana' | 'nunca'>('dia')
  const flag = (k: keyof typeof flags) => (v: boolean) => setFlags((f) => ({ ...f, [k]: v }))
  const channel = (k: keyof typeof channels) => (v: boolean) => setChannels((c) => ({ ...c, [k]: v }))

  return (
    <>
      <Card title="O que avisar" subtitle="Escolha os avisos que chegam para você">
        <div className="switches">
          <Switch label="Atrasos e cancelamentos" hint="Voos das bases que você acompanha" checked={flags.atraso} onChange={flag('atraso')} />
          <Switch label="Reservas em grupo" hint="Pedidos com mais de 10 pessoas" checked={flags.grupo} onChange={flag('grupo')} />
          <Switch label="Metas de receita" hint="Quando uma rota passa ou fica abaixo da meta" checked={flags.receita} onChange={flag('receita')} />
          <Switch label="Novidades do Rota" hint="No máximo um aviso por mês" checked={flags.resumo} onChange={flag('resumo')} />
        </div>
        <div style={{ marginTop: 22 }}>
          <Slider label="Avisar atrasos acima de" value={minutes} onChange={setMinutes} min={5} max={90} step={5} format={(v) => `${v} min`} />
        </div>
      </Card>
      <Card title="Por onde avisar" subtitle="Você pode ligar mais de um canal">
        <div className="form">
          <div className="checks">
            <Checkbox label="E-mail" hint="lia.monteiro@rota.example" checked={channels.email} onChange={channel('email')} />
            <Checkbox label="Aviso no celular" hint="App Rota para iPhone e Android" checked={channels.push} onChange={channel('push')} />
            <Checkbox label="SMS" hint="Só para atrasos acima de 1 hora" checked={channels.sms} onChange={channel('sms')} />
            <Checkbox label="Rádio da torre" hint="Disponível no plano Rede" checked={false} onChange={() => {}} disabled />
          </div>
          <Divider label="Resumo" />
          <RadioGroup
            label="Resumo"
            value={digest}
            onChange={setDigest}
            options={[
              { value: 'dia', label: 'Todo dia às 7h', hint: 'O que mudou nas últimas 24 horas' },
              { value: 'semana', label: 'Toda segunda', hint: 'Os números da semana passada' },
              { value: 'nunca', label: 'Não mandar resumo' },
            ]}
          />
          <SaveBar what="Avisos" />
        </div>
      </Card>
    </>
  )
}

function PlanUsage() {
  const toast = useToast()
  const [plan, setPlan] = useState<Plan>('equipe')
  const [yearly, setYearly] = useState(false)
  const [note, setNote] = useState(true)

  return (
    <>
      {note && (
        <Alert
          tone="warning"
          title="34 de 40 lugares usados"
          onClose={() => setNote(false)}
          action={
            <Button size="sm" variant="dark" onClick={() => setPlan('rede')}>
              Ver plano Rede
            </Button>
          }
        >
          Faltam 6 lugares para o limite do plano Equipe.
        </Alert>
      )}
      <Card
        title="Plano"
        subtitle="Cobrança no cartão final 4410"
        action={<Switch label="Pagar por ano, 2 meses grátis" checked={yearly} onChange={setYearly} />}
      >
        <RadioGroup<Plan>
          label="Plano"
          variant="cards"
          value={plan}
          onChange={setPlan}
          options={PLANS.map((p) => ({ value: p.value, label: p.label, hint: p.hint, extra: yearly ? `${p.price} x 10` : `${p.price}/mês` }))}
        />
        <div className="form__actions" style={{ marginTop: 18 }}>
          <Button
            variant="primary"
            disabled={plan === 'equipe'}
            onClick={() => toast({ title: 'Plano alterado', text: `Agora você está no ${PLANS.find((p) => p.value === plan)?.label}.` })}
          >
            {plan === 'equipe' ? 'Plano atual' : 'Trocar de plano'}
          </Button>
        </div>
      </Card>
      <div className="settings__two">
        <Card title="Consultas por mês" subtitle="Em milhares, limite de 80">
          <BarChart data={USAGE} max={80} highlight={USAGE.length - 1} format={(v) => `${v}k`} />
          <div className="usage">
            <div>
              <span>Lugares</span>
              <b>34 de 40</b>
            </div>
            <ProgressBar value={85} tone="amber" />
            <div>
              <span>Bases</span>
              <b>4 de 4</b>
            </div>
            <ProgressBar value={100} />
          </div>
        </Card>
        <Card title="Arquivos" subtitle="18,4 GB de 50 GB">
          <div className="storage">
            <Donut slices={STORAGE} label="Usado" value="37%" />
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
    <button type="button" className="bz-input__btn" aria-label={show ? 'Esconder senha' : 'Mostrar senha'} onClick={() => setShow((s) => !s)}>
      {show ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  )

  return (
    <>
      <Card title="Senha" subtitle="Troque a cada 6 meses">
        <div className="form">
          <div className="form__row">
            <Input label="Senha nova" type={show ? 'text' : 'password'} autoComplete="new-password" icon={<Lock size={16} />} trailing={eye} value={pass} onChange={(e) => setPass(e.target.value)} />
            <Input
              label="Repita a senha"
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              icon={<Lock size={16} />}
              value={again}
              onChange={(e) => setAgain(e.target.value)}
              error={again.length > 0 && again !== pass && 'As duas senhas estão diferentes'}
            />
          </div>
          {pass && (
            <div className="strength">
              <ProgressBar value={strength} tone={strength < 60 ? 'amber' : undefined} />
              <small>{strength < 40 ? 'Senha fraca' : strength < 60 ? 'Senha média' : 'Senha forte'}</small>
            </div>
          )}
          <div className="form__actions">
            <Button
              variant="primary"
              disabled={pass.length < 8 || pass !== again}
              onClick={() => {
                setPass('')
                setAgain('')
                toast({ title: 'Senha trocada', text: 'Use a senha nova na próxima entrada.' })
              }}
            >
              Trocar senha
            </Button>
          </div>
        </div>
      </Card>
      <Card
        title="Entrada em duas etapas"
        subtitle="Um código no celular além da senha"
        action={<Switch checked={twoStep} onChange={setTwoStep} aria-label="Entrada em duas etapas" />}
      >
        {twoStep ? (
          <Alert tone="success" title="Sua conta está protegida">
            Pedimos o código a cada 30 dias ou em um aparelho novo.
          </Alert>
        ) : (
          <Alert tone="error" title="Sua conta está só com a senha">
            Ligue as duas etapas para evitar acessos de outras pessoas.
          </Alert>
        )}
      </Card>
      <Card title="Aparelhos conectados" subtitle={`${sessions.length} com a sua conta aberta`}>
        <List>
          {sessions.map((s) => (
            <ListItem
              key={s.id}
              leading={<span className="device">{s.device.startsWith('iPhone') ? <Smartphone size={18} /> : <Laptop size={18} />}</span>}
              title={s.device}
              text={s.place}
              trailing={
                s.current ? (
                  <Badge dot>Este aparelho</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSessions((l) => l.filter((x) => x.id !== s.id))
                      toast({ title: 'Sessão encerrada', text: s.device, tone: 'info' })
                    }}
                  >
                    Encerrar
                  </Button>
                )
              }
            />
          ))}
        </List>
      </Card>
      <Card title="Encerrar conta" subtitle="Apaga seu acesso e tira você de todas as bases">
        <Button variant="danger" onClick={() => setClosing(true)}>
          Encerrar minha conta
        </Button>
      </Card>
      <Modal
        size="sm"
        open={closing}
        onClose={() => setClosing(false)}
        title="Encerrar a conta?"
        subtitle="Isso não tem volta. Este é um app de exemplo, então nada é apagado de verdade."
        footer={
          <>
            <Button variant="ghost" onClick={() => setClosing(false)}>
              Voltar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setClosing(false)
                toast({ title: 'Pedido registrado', text: 'Nada foi apagado, é só um exemplo.', tone: 'warning' })
              }}
            >
              Encerrar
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
      <Card title="Perguntas comuns" subtitle="O que a equipe mais pergunta">
        <Accordion items={FAQ} defaultOpen={['f1']} />
      </Card>
      <div className="settings__two">
        <Card title="Atalhos" subtitle="Funcionam em qualquer tela">
          <List>
            <ListItem title="Buscar em tudo" trailing={<><Kbd>⌘</Kbd><Kbd>K</Kbd></>} />
            <ListItem title="Nova tarefa" trailing={<Kbd>N</Kbd>} />
            <ListItem title="Ir para Voos" trailing={<><Kbd>G</Kbd><Kbd>V</Kbd></>} />
            <ListItem title="Fechar janela" trailing={<Kbd>Esc</Kbd>} />
          </List>
        </Card>
        <Card title="Chamados" subtitle="Seus pedidos ao suporte">
          <EmptyState
            icon={<Inbox size={24} />}
            title="Nenhum chamado aberto"
            text="Quando você falar com o suporte, a conversa aparece aqui."
            action={
              <Button variant="soft" size="sm" icon={<ShieldCheck size={15} />}>
                Abrir chamado
              </Button>
            }
          />
        </Card>
      </div>
    </>
  )
}
