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
import { MEMBERS, TASKS, TASK_COLUMNS, TASK_TAGS, type Task, type TaskStatus, type TaskTag } from './people'

const TAG_TONE: Record<TaskTag, Tone> = { Voo: 'primary', Hotel: 'amber', Cliente: 'neutral', Manutenção: 'coral' }

const SHIFT = [
  { label: 'Conferir voos', hint: '13 partidas' },
  { label: 'Tratar atrasos', hint: '2 abertos' },
  { label: 'Fechar caixa', hint: 'até 18:00' },
  { label: 'Passar o turno', hint: 'para a noite' },
]

const addDays = (n: number) => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + n)
  return d
}
const dueText = (n: number) => (n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : n === -1 ? 'Ontem' : addDays(n).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }))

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
      if (t.status !== 'feito') out[dayKey(addDays(t.due))] = t.urgent ? 'coral' : 'primary'
    })
    return out
  }, [tasks])

  const agenda = tasks.filter((t) => dayKey(addDays(t.due)) === dayKey(day))

  const move = (id: string, status: TaskStatus) => {
    const task = tasks.find((t) => t.id === id)
    if (!task || task.status === status) return
    setTasks((l) => l.map((t) => (t.id === id ? { ...t, status } : t)))
    if (status === 'feito') toast({ title: 'Tarefa concluída', text: task.title })
  }

  const refresh = () => {
    setLoading(true)
    window.setTimeout(() => {
      setLoading(false)
      toast({ title: 'Quadro atualizado', tone: 'info' })
    }, 1300)
  }

  return (
    <div className="pg-stack">
      <PageHeader
        crumbs={[{ label: 'Início', href: '#/voos' }, { label: 'Tarefas' }]}
        title="Tarefas do turno"
        subtitle="Arraste os cartões entre as colunas para mudar a situação."
        actions={
          <>
            <AvatarGroup names={MEMBERS.slice(0, 7).map((p) => p.name)} max={4} size={34} />
            <Tooltip label="Buscar tarefas novas">
              <IconButton aria-label="Atualizar quadro" onClick={refresh}>
                <RefreshCw size={17} />
              </IconButton>
            </Tooltip>
            <Button variant="primary" icon={<Plus size={17} />} onClick={() => setCreating(true)}>
              Nova tarefa
            </Button>
          </>
        }
      />

      <Card className="shift">
        <div className="shift__text">
          <b>Fechamento do turno</b>
          <small>
            Passo {Math.min(step + 1, SHIFT.length)} de {SHIFT.length}
          </small>
        </div>
        <Steps items={SHIFT} current={step} />
        <Button size="sm" variant={step >= SHIFT.length ? 'soft' : 'dark'} onClick={() => setStep((s) => (s >= SHIFT.length ? 0 : s + 1))}>
          {step >= SHIFT.length ? 'Recomeçar' : 'Concluir passo'}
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
                        <Badge tone={TAG_TONE[t.tag]}>{t.tag}</Badge>
                        {t.urgent && (
                          <Tooltip label="Urgente, precisa sair hoje">
                            <span className="task__fire" tabIndex={0} aria-label="Urgente">
                              <Flame size={15} />
                            </span>
                          </Tooltip>
                        )}
                      </div>
                      <p>{t.title}</p>
                      <div className="task__foot">
                        <span className={t.due < 0 && t.status !== 'feito' ? 'is-late' : undefined}>
                          <CalendarDays size={13} /> {dueText(t.due)}
                        </span>
                        <Tooltip label={t.owner}>
                          <span tabIndex={0}>
                            <Avatar name={t.owner} size={26} />
                          </span>
                        </Tooltip>
                      </div>
                      <label className="task__move">
                        <span>Mover para</span>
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
                {!loading && list.length === 0 && <p className="board__empty">Solte um cartão aqui</p>}
              </section>
            )
          })}
        </div>

        <div className="pg-stack">
          <Card title="Agenda" subtitle="Os dias com ponto têm tarefa com prazo">
            <div className="agenda__cal">
              <Calendar value={day} onChange={setDay} marks={marks} />
            </div>
          </Card>
          <Card title={day.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())} subtitle={`${agenda.length} com prazo neste dia`}>
            {agenda.length ? (
              <List>
                {agenda.map((t) => (
                  <ListItem
                    key={t.id}
                    leading={<Avatar name={t.owner} size={34} />}
                    title={t.title}
                    text={t.owner}
                    trailing={<Badge tone={t.status === 'feito' ? 'primary' : t.urgent ? 'coral' : 'neutral'}>{TASK_COLUMNS.find((c) => c.id === t.status)?.label}</Badge>}
                  />
                ))}
              </List>
            ) : (
              <EmptyState icon={<CalendarCheck size={24} />} title="Dia livre" text="Nenhuma tarefa vence nesta data." />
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
          toast({ title: 'Tarefa criada', text: t.title })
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
  const [tag, setTag] = useState<TaskTag>('Voo')
  const [people, setPeople] = useState(1)
  const [urgent, setUrgent] = useState(false)
  const [tried, setTried] = useState(false)

  const submit = () => {
    setTried(true)
    if (title.trim().length < 4 || !owner || !due) return
    const days = Math.round((due.getTime() - addDays(0).getTime()) / 86400000)
    onCreate({ id: `t${Date.now()}`, title: title.trim(), tag, status: 'fazer', owner, due: days, urgent })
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
      title="Nova tarefa"
      subtitle="Ela entra na coluna A fazer."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" icon={<Plus size={16} />} onClick={submit}>
            Criar tarefa
          </Button>
        </>
      }
    >
      <div className="form">
        <Input
          label="O que precisa ser feito"
          placeholder="Ex.: confirmar hotel do grupo de Lisboa"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={tried && title.trim().length < 4 && 'Escreva um título com pelo menos 4 letras'}
        />
        <div className="bz-ff">
          <span className="bz-ff__label">Tipo</span>
          <div className="chips">
            {TASK_TAGS.map((t) => (
              <Chip key={t} selected={t === tag} onClick={() => setTag(t)}>
                {t}
              </Chip>
            ))}
          </div>
        </div>
        <div className="form__row">
          <Select
            label="Responsável"
            placeholder="Escolha alguém"
            value={owner}
            onChange={setOwner}
            options={MEMBERS.filter((p) => p.status === 'ativo')
              .slice(0, 8)
              .map((p) => ({ value: p.name, label: p.name, hint: p.area, icon: <Avatar name={p.name} size={24} /> }))}
            error={tried && !owner && 'Escolha quem cuida disso'}
          />
          <DatePicker label="Prazo" value={due} onChange={setDue} min={new Date()} error={tried && !due && 'Escolha uma data'} />
        </div>
        <Textarea label="Detalhes" optional rows={3} placeholder="Contexto, links, o que já foi tentado" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="form__row form__row--center">
          <NumberField label="Pessoas necessárias" value={people} onChange={setPeople} min={1} max={9} />
          <Switch label="Urgente" hint="Avisa a equipe na hora" checked={urgent} onChange={setUrgent} />
        </div>
        {urgent && (
          <Alert tone="warning" title="Tarefa urgente">
            Todo mundo de Operações recebe um aviso assim que você criar.
          </Alert>
        )}
      </div>
    </Modal>
  )
}
