import { useMemo, useState } from 'react'
import { CalendarCheck, CalendarDays, Flame, Plus, RefreshCw } from 'lucide-react'
import {
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Calendar,
  Card,
  Chip,
  DatePicker,
  EmptyState,
  IconButton,
  Input,
  List,
  ListItem,
  Modal,
  NumberField,
  PageHeader,
  Select,
  Skeleton,
  Steps,
  Switch,
  Textarea,
  Tooltip,
  dayKey,
  useToast,
  type Tone,
} from '../kit'
import { AREA_LABEL, MEMBERS, TAG_LABEL, TASKS, TASK_COLUMNS, TASK_TAGS, type Task, type TaskStatus, type TaskTag } from './people'
import { LOCALE, tr } from './lang'

const TAG_TONE: Record<TaskTag, Tone> = { Flight: 'primary', Hotel: 'amber', Customer: 'neutral', Maintenance: 'coral' }

const SHIFT = [
  { label: tr('Check flights', 'Conferir voos'), hint: tr('13 departures', '13 partidas') },
  { label: tr('Handle delays', 'Tratar atrasos'), hint: tr('2 open', '2 abertos') },
  { label: tr('Close the cash desk', 'Fechar caixa'), hint: tr('until 18:00', 'até 18:00') },
  { label: tr('Hand over the shift', 'Passar o turno'), hint: tr('to the night', 'para a noite') },
]

const addDays = (n: number) => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + n)
  return d
}
const dueText = (n: number) => (n === 0 ? tr('Today', 'Hoje') : n === 1 ? tr('Tomorrow', 'Amanhã') : n === -1 ? tr('Yesterday', 'Ontem') : addDays(n).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' }))

export function Tasks() {
  const toast = useToast()
  const [tasks, setTasks] = useState(TASKS)
  const [day, setDay] = useState<Date>(() => addDays(0))
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<TaskStatus | null>(null)
  const [creating, setCreating] = useState(false)
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)

  const marks = useMemo(() => {
    const out: Record<string, 'primary' | 'coral' | 'amber'> = {}
    tasks.forEach((t) => {
      if (t.status !== 'done') out[dayKey(addDays(t.due))] = t.urgent ? 'coral' : 'primary'
    })
    return out
  }, [tasks])

  const agenda = tasks.filter((t) => dayKey(addDays(t.due)) === dayKey(day))

  const move = (id: string, status: TaskStatus) => {
    const task = tasks.find((t) => t.id === id)
    if (!task || task.status === status) return
    setTasks((l) => l.map((t) => (t.id === id ? { ...t, status } : t)))
    if (status === 'done') toast({ title: tr('Task done', 'Tarefa concluída'), text: task.title })
  }

  const refresh = () => {
    setLoading(true)
    window.setTimeout(() => {
      setLoading(false)
      toast({ title: tr('Board updated', 'Quadro atualizado'), tone: 'info' })
    }, 1300)
  }

  return (
    <div className="pg-stack">
      <PageHeader
        crumbs={[{ label: tr('Home', 'Início'), href: '#/flights' }, { label: tr('Tasks', 'Tarefas') }]}
        title={tr('Shift tasks', 'Tarefas do turno')}
        subtitle={tr('Drag the cards between the columns to change the status.', 'Arraste os cartões entre as colunas para mudar a situação.')}
        actions={
          <>
            <AvatarGroup names={MEMBERS.slice(0, 7).map((p) => p.name)} max={4} size={34} />
            <Tooltip label={tr('Get new tasks', 'Buscar tarefas novas')}>
              <IconButton aria-label={tr('Refresh the board', 'Atualizar quadro')} onClick={refresh}>
                <RefreshCw size={17} />
              </IconButton>
            </Tooltip>
            <Button variant="primary" icon={<Plus size={17} />} onClick={() => setCreating(true)}>
              {tr('New task', 'Nova tarefa')}
            </Button>
          </>
        }
      />

      <Card className="shift">
        <div className="shift__text">
          <b>{tr('End of shift', 'Fechamento do turno')}</b>
          <small>
            {tr('Step', 'Passo')} {Math.min(step + 1, SHIFT.length)} {tr('of', 'de')} {SHIFT.length}
          </small>
        </div>
        <Steps items={SHIFT} current={step} />
        <Button size="sm" variant={step >= SHIFT.length ? 'soft' : 'dark'} onClick={() => setStep((s) => (s >= SHIFT.length ? 0 : s + 1))}>
          {step >= SHIFT.length ? tr('Start again', 'Recomeçar') : tr('Finish step', 'Concluir passo')}
        </Button>
      </Card>

      <div className="pg pg--2-1">
        <div className="board">
          {TASK_COLUMNS.map((col) => {
            const list = tasks.filter((t) => t.status === col.id)
            return (
              <section
                key={col.id}
                className={`board__col${over === col.id ? ' is-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(col.id)
                }}
                onDragLeave={() => setOver((o) => (o === col.id ? null : o))}
                onDrop={() => {
                  if (dragging) move(dragging, col.id)
                  setOver(null)
                  setDragging(null)
                }}
              >
                <header>
                  <b>{col.label}</b>
                  <span>{list.length}</span>
                </header>
                {loading ? (
                  <>
                    <TaskSkeleton />
                    <TaskSkeleton />
                  </>
                ) : (
                  list.map((t) => (
                    <article
                      key={t.id}
                      className={`task${dragging === t.id ? ' is-dragging' : ''}`}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move'
                        setDragging(t.id)
                      }}
                      onDragEnd={() => {
                        setDragging(null)
                        setOver(null)
                      }}
                    >
                      <div className="task__top">
                        <Badge tone={TAG_TONE[t.tag]}>{TAG_LABEL[t.tag]}</Badge>
                        {t.urgent && (
                          <Tooltip label={tr('Urgent, has to be done today', 'Urgente, precisa sair hoje')}>
                            <span className="task__fire" tabIndex={0} aria-label={tr('Urgent', 'Urgente')}>
                              <Flame size={15} />
                            </span>
                          </Tooltip>
                        )}
                      </div>
                      <p>{t.title}</p>
                      <div className="task__foot">
                        <span className={t.due < 0 && t.status !== 'done' ? 'is-late' : undefined}>
                          <CalendarDays size={13} /> {dueText(t.due)}
                        </span>
                        <Tooltip label={t.owner}>
                          <span tabIndex={0}>
                            <Avatar name={t.owner} size={26} />
                          </span>
                        </Tooltip>
                      </div>
                      <label className="task__move">
                        <span>{tr('Move to', 'Mover para')}</span>
                        <select value={t.status} onChange={(e) => move(t.id, e.target.value as TaskStatus)}>
                          {TASK_COLUMNS.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </article>
                  ))
                )}
                {!loading && list.length === 0 && <p className="board__empty">{tr('Drop a card here', 'Solte um cartão aqui')}</p>}
              </section>
            )
          })}
        </div>

        <div className="pg-stack">
          <Card title="Agenda" subtitle={tr('The days with a dot have a task due', 'Os dias com ponto têm tarefa com prazo')}>
            <div className="agenda__cal">
              <Calendar value={day} onChange={setDay} marks={marks} />
            </div>
          </Card>
          <Card title={day.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())} subtitle={tr(`${agenda.length} due on this day`, `${agenda.length} com prazo neste dia`)}>
            {agenda.length ? (
              <List>
                {agenda.map((t) => (
                  <ListItem
                    key={t.id}
                    leading={<Avatar name={t.owner} size={34} />}
                    title={t.title}
                    text={t.owner}
                    trailing={<Badge tone={t.status === 'done' ? 'primary' : t.urgent ? 'coral' : 'neutral'}>{TASK_COLUMNS.find((c) => c.id === t.status)?.label}</Badge>}
                  />
                ))}
              </List>
            ) : (
              <EmptyState icon={<CalendarCheck size={24} />} title={tr('Free day', 'Dia livre')} text={tr('No task is due on this date.', 'Nenhuma tarefa vence nesta data.')} />
            )}
          </Card>
        </div>
      </div>

      <NewTask
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={(t) => {
          setTasks((l) => [t, ...l])
          setCreating(false)
          toast({ title: tr('Task created', 'Tarefa criada'), text: t.title })
        }}
      />
    </div>
  )
}

function TaskSkeleton() {
  return (
    <div className="task" aria-hidden>
      <Skeleton width={64} height={22} radius={999} />
      <Skeleton style={{ marginTop: 12 }} />
      <Skeleton width="70%" style={{ marginTop: 8 }} />
      <div className="task__foot" style={{ marginTop: 14 }}>
        <Skeleton width={70} height={12} />
        <Skeleton circle height={26} />
      </div>
    </div>
  )
}

function NewTask({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: (t: Task) => void }) {
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [owner, setOwner] = useState<string | null>(null)
  const [due, setDue] = useState<Date | null>(null)
  const [tag, setTag] = useState<TaskTag>('Flight')
  const [people, setPeople] = useState(1)
  const [urgent, setUrgent] = useState(false)
  const [tried, setTried] = useState(false)

  const submit = () => {
    setTried(true)
    if (title.trim().length < 4 || !owner || !due) return
    const days = Math.round((due.getTime() - addDays(0).getTime()) / 86400000)
    onCreate({ id: `t${Date.now()}`, title: title.trim(), tag, status: 'todo', owner, due: days, urgent })
    setTitle('')
    setNotes('')
    setOwner(null)
    setDue(null)
    setUrgent(false)
    setPeople(1)
    setTried(false)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tr('New task', 'Nova tarefa')}
      subtitle={tr('It goes in the To do column.', 'Ela entra na coluna A fazer.')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tr('Cancel', 'Cancelar')}
          </Button>
          <Button variant="primary" icon={<Plus size={16} />} onClick={submit}>
            {tr('Create task', 'Criar tarefa')}
          </Button>
        </>
      }
    >
      <div className="form">
        <Input
          label={tr('What needs to be done', 'O que precisa ser feito')}
          placeholder={tr('For example: confirm the hotel of the Lisbon group', 'Ex.: confirmar hotel do grupo de Lisboa')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={tried && title.trim().length < 4 && tr('Write a title with at least 4 characters', 'Escreva um título com pelo menos 4 letras')}
        />
        <div className="bz-ff">
          <span className="bz-ff__label">{tr('Type', 'Tipo')}</span>
          <div className="chips">
            {TASK_TAGS.map((t) => (
              <Chip key={t} selected={t === tag} onClick={() => setTag(t)}>
                {TAG_LABEL[t]}
              </Chip>
            ))}
          </div>
        </div>
        <div className="form__row">
          <Select
            label={tr('Owner', 'Responsável')}
            placeholder={tr('Choose someone', 'Escolha alguém')}
            value={owner}
            onChange={setOwner}
            options={MEMBERS.filter((p) => p.status === 'active')
              .slice(0, 8)
              .map((p) => ({ value: p.name, label: p.name, hint: AREA_LABEL[p.area], icon: <Avatar name={p.name} size={24} /> }))}
            error={tried && !owner && tr('Choose who takes care of this', 'Escolha quem cuida disso')}
          />
          <DatePicker label={tr('Due date', 'Prazo')} value={due} onChange={setDue} min={new Date()} error={tried && !due && tr('Pick a date', 'Escolha uma data')} />
        </div>
        <Textarea label={tr('Details', 'Detalhes')} optional rows={3} placeholder={tr('Context, links, what was already tried', 'Contexto, links, o que já foi tentado')} value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="form__row form__row--center">
          <NumberField label={tr('People needed', 'Pessoas necessárias')} value={people} onChange={setPeople} min={1} max={9} />
          <Switch label={tr('Urgent', 'Urgente')} hint={tr('Notifies the team right away', 'Avisa a equipe na hora')} checked={urgent} onChange={setUrgent} />
        </div>
        {urgent && (
          <Alert tone="warning" title={tr('Urgent task', 'Tarefa urgente')}>
            {tr('Everyone in Operations gets a notification as soon as you create it.', 'Todo mundo de Operações recebe um aviso assim que você criar.')}
          </Alert>
        )}
      </div>
    </Modal>
  )
}
