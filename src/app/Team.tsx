import { useMemo, useState } from 'react'
import { Download, Mail, MoreHorizontal, Pencil, Search, SearchX, ShieldCheck, Trash2, UserPlus, Users, Wifi, ListChecks } from 'lucide-react'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Drawer,
  EmptyState,
  IconButton,
  Input,
  LineTabs,
  Menu,
  Modal,
  PageHeader,
  Pagination,
  RadioGroup,
  Select,
  Sparkline,
  StatCard,
  Switch,
  Table,
  Timeline,
  useToast,
  type Column,
  type Tone,
} from '../kit'
import { ACCESS_LABEL, ACTIVITY, AREA_LABEL, MEMBERS, type Access, type Area, type Member, type MemberStatus } from './people'
import { tr } from './lang'

const STATUS: Record<MemberStatus, { label: string; tone: Tone }> = {
  active: { label: tr('Active', 'Ativo'), tone: 'primary' },
  away: { label: tr('Away', 'Ausente'), tone: 'amber' },
  invited: { label: tr('Invited', 'Convidado'), tone: 'neutral' },
}

const AREAS: Area[] = ['Operations', 'Customer service', 'Revenue', 'Maintenance']
const PER_PAGE = 7

type Tab = 'all' | MemberStatus
type AreaFilter = 'all' | Area

export function Team() {
  const toast = useToast()
  const [members, setMembers] = useState(MEMBERS)
  const [tab, setTab] = useState<Tab>('all')
  const [query, setQuery] = useState('')
  const [area, setArea] = useState<AreaFilter>('all')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string[] | null>(null)
  const [inviting, setInviting] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return members.filter(
      (p) =>
        (tab === 'all' || p.status === tab) &&
        (area === 'all' || p.area === area) &&
        (!q || p.name.toLowerCase().includes(q) || p.email.includes(q)),
    )
  }, [members, tab, area, query])

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const current = Math.min(page, pages)
  const open = members.find((p) => p.id === openId) ?? null
  const count = (s: MemberStatus) => members.filter((p) => p.status === s).length

  const update = (id: string, patch: Partial<Member>) => setMembers((l) => l.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  const remove = (ids: string[]) => {
    const before = members
    setMembers((l) => l.filter((p) => !ids.includes(p.id)))
    setSelected((s) => s.filter((id) => !ids.includes(id)))
    setRemoving(null)
    setOpenId(null)
    toast({
      title: ids.length === 1 ? tr('Person removed', 'Pessoa removida') : tr(`${ids.length} people removed`, `${ids.length} pessoas removidas`),
      text: tr('The access was removed right away.', 'O acesso foi cortado na hora.'),
      action: { label: tr('Undo', 'Desfazer'), onClick: () => setMembers(before) },
    })
  }

  const columns: Column<Member>[] = [
    {
      id: 'name',
      header: tr('Person', 'Pessoa'),
      sort: (a, b) => a.name.localeCompare(b.name),
      cell: (p) => (
        <div className="tm-person">
          <Avatar name={p.name} size={36} />
          <div>
            <b>{p.name}</b>
            <small>{p.email}</small>
          </div>
        </div>
      ),
    },
    { id: 'area', header: tr('Area', 'Área'), sort: (a, b) => AREA_LABEL[a.area].localeCompare(AREA_LABEL[b.area]), cell: (p) => <Badge tone="neutral">{AREA_LABEL[p.area]}</Badge> },
    { id: 'base', header: 'Base', cell: (p) => <b>{p.base}</b> },
    { id: 'access', header: tr('Access', 'Acesso'), cell: (p) => ACCESS_LABEL[p.access] },
    {
      id: 'status',
      header: tr('Status', 'Situação'),
      cell: (p) => (
        <Badge tone={STATUS[p.status].tone} dot>
          {STATUS[p.status].label}
        </Badge>
      ),
    },
    { id: 'tasks', header: tr('Tasks', 'Tarefas'), align: 'right', sort: (a, b) => a.tasks - b.tasks, cell: (p) => <b>{p.tasks}</b> },
    { id: 'last', header: tr('Last seen', 'Último acesso'), cell: (p) => <small>{p.last}</small> },
    {
      id: 'menu',
      header: '',
      align: 'right',
      width: 56,
      cell: (p) => (
        <Menu
          trigger={
            <IconButton className="tm-more" aria-label={tr(`Actions for ${p.name}`, `Ações para ${p.name}`)}>
              <MoreHorizontal size={17} />
            </IconButton>
          }
          items={[
            { id: 'open', label: tr('See details', 'Ver detalhes'), icon: <Pencil size={16} />, onSelect: () => setOpenId(p.id) },
            {
              id: 'mail',
              label: p.status === 'invited' ? tr('Send the invite again', 'Reenviar convite') : tr('Send message', 'Enviar mensagem'),
              icon: <Mail size={16} />,
              onSelect: () => toast({ title: p.status === 'invited' ? tr('Invite sent again', 'Convite reenviado') : tr('Message opened', 'Mensagem aberta'), text: p.email, tone: 'info' }),
            },
            { id: 'del', label: tr('Remove from the team', 'Remover da equipe'), icon: <Trash2 size={16} />, danger: true, divider: true, onSelect: () => setRemoving([p.id]) },
          ]}
        />
      ),
    },
  ]

  return (
    <div className="pg-stack">
      <PageHeader
        crumbs={[{ label: tr('Home', 'Início'), href: '#/flights' }, { label: tr('Team', 'Equipe') }]}
        title={tr('Team', 'Equipe')}
        subtitle={tr('Who has access to Rota, at which base and with which permission.', 'Quem tem acesso ao Rota, em qual base e com qual permissão.')}
        actions={
          <>
            <Button variant="soft" icon={<Download size={16} />} onClick={() => toast({ title: tr('List exported', 'Lista exportada'), text: tr(`${filtered.length} people in team.csv`, `${filtered.length} pessoas em equipe.csv`) })}>
              {tr('Export', 'Exportar')}
            </Button>
            <Button variant="primary" icon={<UserPlus size={16} />} onClick={() => setInviting(true)}>
              {tr('Invite person', 'Convidar pessoa')}
            </Button>
          </>
        }
      />

      <div className="stats">
        <StatCard label={tr('People', 'Pessoas')} value={members.length} delta={9.5} caption={tr('this month', 'no mês')} icon={<Users size={17} />}>
          <Sparkline data={[17, 18, 18, 19, 21, 21, 22, 23]} />
        </StatCard>
        <StatCard label={tr('Active now', 'Ativas agora')} value={count('active')} caption={tr('in 4 bases', 'em 4 bases')} icon={<Wifi size={17} />}>
          <Sparkline data={[9, 12, 11, 14, 13, 15, 16, 16]} />
        </StatCard>
        <StatCard label={tr('Pending invites', 'Convites pendentes')} value={count('invited')} caption={tr('expire in 7 days', 'vencem em 7 dias')} icon={<Mail size={17} />} />
        <StatCard label={tr('Open tasks', 'Tarefas abertas')} value={members.reduce((a, p) => a + p.tasks, 0)} delta={-4.2} caption={tr('this week', 'na semana')} icon={<ListChecks size={17} />} />
      </div>

      <Card>
        <LineTabs<Tab>
          value={tab}
          onChange={(t) => {
            setTab(t)
            setPage(1)
          }}
          items={[
            { id: 'all', label: tr('All', 'Todos'), count: members.length },
            { id: 'active', label: tr('Active', 'Ativos'), count: count('active') },
            { id: 'away', label: tr('Away', 'Ausentes'), count: count('away') },
            { id: 'invited', label: tr('Invited', 'Convidados'), count: count('invited') },
          ]}
        />

        <div className="tm-tools">
          {selected.length > 0 ? (
            <div className="tm-bulk">
              <b>{selected.length} {tr('selected', 'selecionadas')}</b>
              <Button size="sm" variant="soft" icon={<Mail size={14} />} onClick={() => toast({ title: tr('Message opened', 'Mensagem aberta'), text: tr(`To ${selected.length} people`, `Para ${selected.length} pessoas`), tone: 'info' })}>
                {tr('Message', 'Mensagem')}
              </Button>
              <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={() => setRemoving(selected)}>
                {tr('Remove', 'Remover')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                {tr('Clear', 'Limpar')}
              </Button>
            </div>
          ) : (
            <>
              <div className="tm-search">
                <Input
                  className="bz-input--sm"
                  icon={<Search size={15} />}
                  placeholder={tr('Search by name or e-mail', 'Buscar por nome ou e-mail')}
                  aria-label={tr('Search person', 'Buscar pessoa')}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setPage(1)
                  }}
                />
              </div>
              <div className="tm-filter">
                <Select<AreaFilter>
                  size="sm"
                  value={area}
                  onChange={(v) => {
                    setArea(v)
                    setPage(1)
                  }}
                  options={[{ value: 'all', label: tr('All areas', 'Todas as áreas') }, ...AREAS.map((a) => ({ value: a, label: AREA_LABEL[a] }))]}
                />
              </div>
            </>
          )}
        </div>

        <Table
          columns={columns}
          rows={filtered}
          page={current}
          pageSize={PER_PAGE}
          rowKey={(p) => p.id}
          selected={selected}
          onSelectedChange={setSelected}
          onRowClick={(p) => setOpenId(p.id)}
          activeKey={openId}
          empty={
            <EmptyState
              icon={<SearchX size={24} />}
              title={tr('Nobody here', 'Ninguém por aqui')}
              text={tr('No person matches the search and the filters you chose.', 'Nenhuma pessoa bate com a busca e os filtros que você escolheu.')}
              action={
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => {
                    setQuery('')
                    setArea('all')
                    setTab('all')
                  }}
                >
                  {tr('Clear filters', 'Limpar filtros')}
                </Button>
              }
            />
          }
        />

        {filtered.length > 0 && (
          <div className="tm-foot">
            <small>
              {tr('Showing', 'Mostrando')} {(current - 1) * PER_PAGE + 1} {tr('to', 'a')} {Math.min(current * PER_PAGE, filtered.length)} {tr('of', 'de')} {filtered.length}
            </small>
            <Pagination page={current} pages={pages} onChange={setPage} />
          </div>
        )}
      </Card>

      <Drawer
        open={!!open}
        onClose={() => setOpenId(null)}
        title={open?.name}
        subtitle={open?.email}
        footer={
          open && (
            <>
              <Button variant="ghost" icon={<Trash2 size={16} />} onClick={() => setRemoving([open.id])}>
                {tr('Remove', 'Remover')}
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setOpenId(null)
                  toast({ title: tr('Changes saved', 'Alterações salvas'), text: open.name })
                }}
              >
                {tr('Save', 'Salvar')}
              </Button>
            </>
          )
        }
      >
        {open && (
          <div className="tm-detail">
            <div className="tm-detail__top">
              <Avatar name={open.name} size={72} />
              <div>
                <Badge tone={STATUS[open.status].tone} dot>
                  {STATUS[open.status].label}
                </Badge>
                <p>
                  {AREA_LABEL[open.area]}, base {open.base}
                </p>
                <small>{tr('Last seen', 'Último acesso')} {open.last}</small>
              </div>
            </div>

            {open.status === 'invited' && (
              <Alert tone="warning" title={tr('Invite not accepted yet', 'Convite ainda não aceito')}>
                {tr('The person only joins after opening the invite e-mail.', 'A pessoa só entra depois de abrir o e-mail de convite.')}
              </Alert>
            )}

            <Select<Access>
              label={tr('Access', 'Acesso')}
              value={open.access}
              onChange={(v) => update(open.id, { access: v })}
              options={[
                { value: 'admin', label: tr('Admin', 'Administra'), hint: tr('Changes everything, even the plan', 'Muda tudo, até o plano'), icon: <ShieldCheck size={16} /> },
                { value: 'editor', label: tr('Editor', 'Edita'), hint: tr('Creates and changes flights and bookings', 'Cria e altera voos e reservas') },
                { value: 'viewer', label: tr('Viewer', 'Só lê'), hint: tr('Sees the dashboards, without changing them', 'Vê os painéis, sem alterar') },
              ]}
            />
            <Select<Area> label={tr('Area', 'Área')} value={open.area} onChange={(v) => update(open.id, { area: v })} options={AREAS.map((a) => ({ value: a, label: AREA_LABEL[a] }))} />

            <div className="tm-switches">
              <Switch
                label={tr('Active account', 'Conta ativa')}
                hint={tr('Turn it off to pause the access without removing it', 'Desligue para pausar o acesso sem remover')}
                checked={open.status !== 'away'}
                disabled={open.status === 'invited'}
                onChange={(on) => update(open.id, { status: on ? 'active' : 'away' })}
              />
            </div>

            <h4>{tr('Activity', 'Atividade')}</h4>
            <Timeline items={ACTIVITY} />
          </div>
        )}
      </Drawer>

      <InviteModal
        open={inviting}
        onClose={() => setInviting(false)}
        onInvite={(p) => {
          setMembers((l) => [p, ...l])
          setInviting(false)
          setTab('all')
          setPage(1)
          toast({ title: tr('Invite sent', 'Convite enviado'), text: tr(`${p.name} will get the e-mail soon.`, `${p.name} recebe o e-mail em instantes.`) })
        }}
      />

      <Modal
        size="sm"
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={removing?.length === 1 ? tr('Remove this person?', 'Remover esta pessoa?') : tr(`Remove ${removing?.length} people?`, `Remover ${removing?.length} pessoas?`)}
        subtitle={tr('The access to Rota is removed right away. The tasks stay with no owner.', 'O acesso ao Rota é cortado na hora. As tarefas ficam sem dono.')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRemoving(null)}>
              {tr('Cancel', 'Cancelar')}
            </Button>
            <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => removing && remove(removing)}>
              {tr('Remove', 'Remover')}
            </Button>
          </>
        }
      />
    </div>
  )
}

function InviteModal({ open, onClose, onInvite }: { open: boolean; onClose: () => void; onInvite: (p: Member) => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [area, setArea] = useState<Area | null>(null)
  const [access, setAccess] = useState<Access>('editor')
  const [welcome, setWelcome] = useState(true)
  const [tried, setTried] = useState(false)

  const errors = {
    name: name.trim().length < 3 ? tr('Write the full name', 'Escreva o nome completo') : '',
    email: /^\S+@\S+\.\S+$/.test(email) ? '' : tr('This e-mail does not look right', 'Esse e-mail não parece certo'),
    area: area ? '' : tr('Choose an area', 'Escolha uma área'),
  }

  const submit = () => {
    setTried(true)
    if (errors.name || errors.email || !area) return
    onInvite({ id: `m${Date.now()}`, name: name.trim(), email, area, base: 'GRU', access, status: 'invited', last: tr('never', 'nunca'), tasks: 0 })
    setName('')
    setEmail('')
    setArea(null)
    setAccess('editor')
    setTried(false)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tr('Invite person', 'Convidar pessoa')}
      subtitle={tr('They get an e-mail with the sign in link.', 'Ela recebe um e-mail com o link de entrada.')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tr('Cancel', 'Cancelar')}
          </Button>
          <Button variant="primary" icon={<Mail size={16} />} onClick={submit}>
            {tr('Send invite', 'Enviar convite')}
          </Button>
        </>
      }
    >
      <div className="form">
        <Input label={tr('Name', 'Nome')} placeholder={tr('First and last name', 'Nome e sobrenome')} value={name} onChange={(e) => setName(e.target.value)} error={tried && errors.name} />
        <Input
          label={tr('Work e-mail', 'E-mail de trabalho')}
          type="email"
          icon={<Mail size={16} />}
          placeholder={tr('name@company.com', 'nome@empresa.com')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={tried && errors.email}
        />
        <Select<Area> label={tr('Area', 'Área')} value={area} onChange={setArea} placeholder={tr('Choose the area', 'Escolha a área')} options={AREAS.map((a) => ({ value: a, label: AREA_LABEL[a] }))} error={tried && errors.area} />
        <div className="bz-ff">
          <span className="bz-ff__label">{tr('Access', 'Acesso')}</span>
          <RadioGroup<Access>
            label={tr('Access', 'Acesso')}
            variant="cards"
            value={access}
            onChange={setAccess}
            options={[
              { value: 'viewer', label: tr('Viewer', 'Só lê'), hint: tr('Sees the dashboards', 'Vê os painéis') },
              { value: 'editor', label: tr('Editor', 'Edita'), hint: tr('Creates and changes', 'Cria e altera') },
              { value: 'admin', label: tr('Admin', 'Administra'), hint: tr('Changes everything', 'Muda tudo') },
            ]}
          />
        </div>
        <Checkbox label={tr('Send the first steps guide', 'Mandar o guia de primeiros passos')} hint={tr('A short e-mail with what to do on the first day', 'Um e-mail curto com o que fazer no primeiro dia')} checked={welcome} onChange={setWelcome} />
      </div>
    </Modal>
  )
}
