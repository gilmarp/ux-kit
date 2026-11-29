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
import { ACCESS_LABEL, ACTIVITY, MEMBERS, type Access, type Area, type Member, type MemberStatus } from './people'

const STATUS: Record<MemberStatus, { label: string; tone: Tone }> = {
  ativo: { label: 'Ativo', tone: 'primary' },
  ausente: { label: 'Ausente', tone: 'amber' },
  convidado: { label: 'Convidado', tone: 'neutral' },
}

const AREAS: Area[] = ['Operações', 'Atendimento', 'Receita', 'Manutenção']
const PER_PAGE = 7

type Tab = 'todos' | MemberStatus
type AreaFilter = 'todas' | Area

export function Team() {
  const toast = useToast()
  const [members, setMembers] = useState(MEMBERS)
  const [tab, setTab] = useState<Tab>('todos')
  const [query, setQuery] = useState('')
  const [area, setArea] = useState<AreaFilter>('todas')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string[] | null>(null)
  const [inviting, setInviting] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return members.filter(
      (p) =>
        (tab === 'todos' || p.status === tab) &&
        (area === 'todas' || p.area === area) &&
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
      title: ids.length === 1 ? 'Pessoa removida' : `${ids.length} pessoas removidas`,
      text: 'O acesso foi cortado na hora.',
      action: { label: 'Desfazer', onClick: () => setMembers(before) },
    })
  }

  const columns: Column<Member>[] = [
    {
      id: 'name',
      header: 'Pessoa',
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
    { id: 'area', header: 'Área', sort: (a, b) => a.area.localeCompare(b.area), cell: (p) => <Badge tone="neutral">{p.area}</Badge> },
    { id: 'base', header: 'Base', cell: (p) => <b>{p.base}</b> },
    { id: 'access', header: 'Acesso', cell: (p) => ACCESS_LABEL[p.access] },
    {
      id: 'status',
      header: 'Situação',
      cell: (p) => (
        <Badge tone={STATUS[p.status].tone} dot>
          {STATUS[p.status].label}
        </Badge>
      ),
    },
    { id: 'tasks', header: 'Tarefas', align: 'right', sort: (a, b) => a.tasks - b.tasks, cell: (p) => <b>{p.tasks}</b> },
    { id: 'last', header: 'Último acesso', cell: (p) => <small>{p.last}</small> },
    {
      id: 'menu',
      header: '',
      align: 'right',
      width: 56,
      cell: (p) => (
        <Menu
          trigger={
            <IconButton className="tm-more" aria-label={`Ações para ${p.name}`}>
              <MoreHorizontal size={17} />
            </IconButton>
          }
          items={[
            { id: 'open', label: 'Ver detalhes', icon: <Pencil size={16} />, onSelect: () => setOpenId(p.id) },
            {
              id: 'mail',
              label: p.status === 'convidado' ? 'Reenviar convite' : 'Enviar mensagem',
              icon: <Mail size={16} />,
              onSelect: () => toast({ title: p.status === 'convidado' ? 'Convite reenviado' : 'Mensagem aberta', text: p.email, tone: 'info' }),
            },
            { id: 'del', label: 'Remover da equipe', icon: <Trash2 size={16} />, danger: true, divider: true, onSelect: () => setRemoving([p.id]) },
          ]}
        />
      ),
    },
  ]

  return (
    <div className="pg-stack">
      <PageHeader
        crumbs={[{ label: 'Início', href: '#/voos' }, { label: 'Equipe' }]}
        title="Equipe"
        subtitle="Quem tem acesso ao Rota, em qual base e com qual permissão."
        actions={
          <>
            <Button variant="soft" icon={<Download size={16} />} onClick={() => toast({ title: 'Lista exportada', text: `${filtered.length} pessoas em equipe.csv` })}>
              Exportar
            </Button>
            <Button variant="primary" icon={<UserPlus size={16} />} onClick={() => setInviting(true)}>
              Convidar pessoa
            </Button>
          </>
        }
      />

      <div className="stats">
        <StatCard label="Pessoas" value={members.length} delta={9.5} caption="no mês" icon={<Users size={17} />}>
          <Sparkline data={[17, 18, 18, 19, 21, 21, 22, 23]} />
        </StatCard>
        <StatCard label="Ativas agora" value={count('ativo')} caption="em 4 bases" icon={<Wifi size={17} />}>
          <Sparkline data={[9, 12, 11, 14, 13, 15, 16, 16]} />
        </StatCard>
        <StatCard label="Convites pendentes" value={count('convidado')} caption="vencem em 7 dias" icon={<Mail size={17} />} />
        <StatCard label="Tarefas abertas" value={members.reduce((a, p) => a + p.tasks, 0)} delta={-4.2} caption="na semana" icon={<ListChecks size={17} />} />
      </div>

      <Card>
        <LineTabs<Tab>
          value={tab}
          onChange={(t) => {
            setTab(t)
            setPage(1)
          }}
          items={[
            { id: 'todos', label: 'Todos', count: members.length },
            { id: 'ativo', label: 'Ativos', count: count('ativo') },
            { id: 'ausente', label: 'Ausentes', count: count('ausente') },
            { id: 'convidado', label: 'Convidados', count: count('convidado') },
          ]}
        />

        <div className="tm-tools">
          {selected.length > 0 ? (
            <div className="tm-bulk">
              <b>{selected.length} selecionadas</b>
              <Button size="sm" variant="soft" icon={<Mail size={14} />} onClick={() => toast({ title: 'Mensagem aberta', text: `Para ${selected.length} pessoas`, tone: 'info' })}>
                Mensagem
              </Button>
              <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={() => setRemoving(selected)}>
                Remover
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                Limpar
              </Button>
            </div>
          ) : (
            <>
              <div className="tm-search">
                <Input
                  className="bz-input--sm"
                  icon={<Search size={15} />}
                  placeholder="Buscar por nome ou e-mail"
                  aria-label="Buscar pessoa"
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
                  options={[{ value: 'todas', label: 'Todas as áreas' }, ...AREAS.map((a) => ({ value: a, label: a }))]}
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
              title="Ninguém por aqui"
              text="Nenhuma pessoa bate com a busca e os filtros que você escolheu."
              action={
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => {
                    setQuery('')
                    setArea('todas')
                    setTab('todos')
                  }}
                >
                  Limpar filtros
                </Button>
              }
            />
          }
        />

        {filtered.length > 0 && (
          <div className="tm-foot">
            <small>
              Mostrando {(current - 1) * PER_PAGE + 1} a {Math.min(current * PER_PAGE, filtered.length)} de {filtered.length}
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
                Remover
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setOpenId(null)
                  toast({ title: 'Alterações salvas', text: open.name })
                }}
              >
                Salvar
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
                  {open.area}, base {open.base}
                </p>
                <small>Último acesso {open.last}</small>
              </div>
            </div>

            {open.status === 'convidado' && (
              <Alert tone="warning" title="Convite ainda não aceito">
                A pessoa só entra depois de abrir o e-mail de convite.
              </Alert>
            )}

            <Select<Access>
              label="Acesso"
              value={open.access}
              onChange={(v) => update(open.id, { access: v })}
              options={[
                { value: 'admin', label: 'Administra', hint: 'Muda tudo, até o plano', icon: <ShieldCheck size={16} /> },
                { value: 'editor', label: 'Edita', hint: 'Cria e altera voos e reservas' },
                { value: 'leitor', label: 'Só lê', hint: 'Vê os painéis, sem alterar' },
              ]}
            />
            <Select<Area> label="Área" value={open.area} onChange={(v) => update(open.id, { area: v })} options={AREAS.map((a) => ({ value: a, label: a }))} />

            <div className="tm-switches">
              <Switch
                label="Conta ativa"
                hint="Desligue para pausar o acesso sem remover"
                checked={open.status !== 'ausente'}
                disabled={open.status === 'convidado'}
                onChange={(on) => update(open.id, { status: on ? 'ativo' : 'ausente' })}
              />
            </div>

            <h4>Atividade</h4>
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
          setTab('todos')
          setPage(1)
          toast({ title: 'Convite enviado', text: `${p.name} recebe o e-mail em instantes.` })
        }}
      />

      <Modal
        size="sm"
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={removing?.length === 1 ? 'Remover esta pessoa?' : `Remover ${removing?.length} pessoas?`}
        subtitle="O acesso ao Rota é cortado na hora. As tarefas ficam sem dono."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRemoving(null)}>
              Cancelar
            </Button>
            <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => removing && remove(removing)}>
              Remover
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
    name: name.trim().length < 3 ? 'Escreva o nome completo' : '',
    email: /^\S+@\S+\.\S+$/.test(email) ? '' : 'Esse e-mail não parece certo',
    area: area ? '' : 'Escolha uma área',
  }

  const submit = () => {
    setTried(true)
    if (errors.name || errors.email || !area) return
    onInvite({ id: `m${Date.now()}`, name: name.trim(), email, area, base: 'GRU', access, status: 'convidado', last: 'nunca', tasks: 0 })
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
      title="Convidar pessoa"
      subtitle="Ela recebe um e-mail com o link de entrada."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" icon={<Mail size={16} />} onClick={submit}>
            Enviar convite
          </Button>
        </>
      }
    >
      <div className="form">
        <Input label="Nome" placeholder="Nome e sobrenome" value={name} onChange={(e) => setName(e.target.value)} error={tried && errors.name} />
        <Input
          label="E-mail de trabalho"
          type="email"
          icon={<Mail size={16} />}
          placeholder="nome@empresa.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={tried && errors.email}
        />
        <Select<Area> label="Área" value={area} onChange={setArea} placeholder="Escolha a área" options={AREAS.map((a) => ({ value: a, label: a }))} error={tried && errors.area} />
        <div className="bz-ff">
          <span className="bz-ff__label">Acesso</span>
          <RadioGroup<Access>
            label="Acesso"
            variant="cards"
            value={access}
            onChange={setAccess}
            options={[
              { value: 'leitor', label: 'Só lê', hint: 'Vê os painéis' },
              { value: 'editor', label: 'Edita', hint: 'Cria e altera' },
              { value: 'admin', label: 'Administra', hint: 'Muda tudo' },
            ]}
          />
        </div>
        <Checkbox label="Mandar o guia de primeiros passos" hint="Um e-mail curto com o que fazer no primeiro dia" checked={welcome} onChange={setWelcome} />
      </div>
    </Modal>
  )
}
