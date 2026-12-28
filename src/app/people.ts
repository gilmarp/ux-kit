import { fig, tr } from './lang'

// Made up data for the Team, Tasks and Settings screens.

export type Area = 'Operations' | 'Customer service' | 'Revenue' | 'Maintenance'
export const AREA_LABEL: Record<Area, string> = { Operations: tr('Operations', 'Operações'), 'Customer service': tr('Customer service', 'Atendimento'), Revenue: tr('Revenue', 'Receita'), Maintenance: tr('Maintenance', 'Manutenção') }

export type Access = 'admin' | 'editor' | 'viewer'
export type MemberStatus = 'active' | 'away' | 'invited'

export type Member = {
  id: string
  name: string
  email: string
  area: Area
  base: string
  access: Access
  status: MemberStatus
  last: string
  tasks: number
}

const m = (id: number, name: string, area: Area, base: string, access: Access, status: MemberStatus, last: string, tasks: number): Member => ({
  id: `m${id}`,
  name,
  email: `${name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(' ', '.')}@rota.example`,
  area,
  base,
  access,
  status,
  last,
  tasks,
})

export const MEMBERS: Member[] = [
  m(1, 'Lia Monteiro', 'Operations', 'GRU', 'admin', 'active', tr('now', 'agora'), 7),
  m(2, 'Nuno Barreto', 'Operations', 'GRU', 'editor', 'active', tr('4 min ago', 'há 4 min'), 5),
  m(3, 'Isabel Costa', 'Revenue', 'GRU', 'editor', 'active', tr('12 min ago', 'há 12 min'), 3),
  m(4, 'Caio Fontes', 'Maintenance', 'REC', 'editor', 'away', tr('yesterday', 'ontem'), 9),
  m(5, 'Marta Queiroz', 'Customer service', 'REC', 'viewer', 'active', tr('1 h ago', 'há 1 h'), 2),
  m(6, 'Davi Rangel', 'Operations', 'BSB', 'editor', 'active', tr('20 min ago', 'há 20 min'), 4),
  m(7, 'Helena Prado', 'Revenue', 'GRU', 'admin', 'active', tr('2 h ago', 'há 2 h'), 6),
  m(8, 'Otto Siqueira', 'Maintenance', 'GRU', 'viewer', 'invited', tr('never', 'nunca'), 0),
  m(9, 'Bruna Leal', 'Customer service', 'SSA', 'editor', 'active', tr('35 min ago', 'há 35 min'), 8),
  m(10, 'Enzo Tavares', 'Operations', 'REC', 'viewer', 'away', tr('3 days ago', 'há 3 dias'), 1),
  m(11, 'Clara Duarte', 'Customer service', 'GRU', 'editor', 'active', tr('8 min ago', 'há 8 min'), 5),
  m(12, 'Ravi Moura', 'Revenue', 'BSB', 'viewer', 'invited', tr('never', 'nunca'), 0),
  m(13, 'Sofia Brandt', 'Operations', 'SSA', 'editor', 'active', tr('50 min ago', 'há 50 min'), 3),
  m(14, 'Tiago Arantes', 'Maintenance', 'REC', 'editor', 'active', tr('1 h ago', 'há 1 h'), 11),
  m(15, 'Yara Pimentel', 'Customer service', 'GRU', 'viewer', 'active', tr('3 h ago', 'há 3 h'), 2),
  m(16, 'Igor Sarmento', 'Operations', 'GRU', 'editor', 'away', tr('2 days ago', 'há 2 dias'), 4),
  m(17, 'Lara Teles', 'Revenue', 'SSA', 'editor', 'active', tr('15 min ago', 'há 15 min'), 6),
  m(18, 'Paulo Vidal', 'Maintenance', 'BSB', 'viewer', 'invited', tr('never', 'nunca'), 0),
  m(19, 'Nina Azevedo', 'Customer service', 'REC', 'editor', 'active', tr('27 min ago', 'há 27 min'), 7),
  m(20, 'Hugo Castilho', 'Operations', 'BSB', 'admin', 'active', tr('6 min ago', 'há 6 min'), 5),
  m(21, 'Alice Rezende', 'Revenue', 'GRU', 'viewer', 'active', tr('4 h ago', 'há 4 h'), 1),
  m(22, 'Breno Galvão', 'Maintenance', 'SSA', 'editor', 'active', tr('1 h ago', 'há 1 h'), 8),
  m(23, 'Dora Lins', 'Customer service', 'BSB', 'viewer', 'away', tr('5 days ago', 'há 5 dias'), 0),
]

export const ACCESS_LABEL: Record<Access, string> = { admin: tr('Admin', 'Administra'), editor: tr('Editor', 'Edita'), viewer: tr('Viewer', 'Só lê') }

export type TaskStatus = 'todo' | 'doing' | 'done'
export type TaskTag = 'Flight' | 'Hotel' | 'Customer' | 'Maintenance'

export const TAG_LABEL: Record<TaskTag, string> = { Flight: tr('Flight', 'Voo'), Hotel: 'Hotel', Customer: tr('Customer', 'Cliente'), Maintenance: tr('Maintenance', 'Manutenção') }

export type Task = {
  id: string
  title: string
  tag: TaskTag
  status: TaskStatus
  owner: string
  /** Due date in days counted from today. */
  due: number
  urgent?: boolean
}

export const TASKS: Task[] = [
  { id: 't1', title: tr('Rebook the RT 317 passengers', 'Remarcar passageiros do RT 317'), tag: 'Flight', status: 'todo', owner: 'Nuno Barreto', due: 0, urgent: true },
  { id: 't2', title: tr('Confirm the room block in Lisbon', 'Confirmar bloqueio de quartos em Lisboa'), tag: 'Hotel', status: 'todo', owner: 'Isabel Costa', due: 1 },
  { id: 't3', title: tr('Answer the group of 42 people to Recife', 'Responder grupo de 42 pessoas para Recife'), tag: 'Customer', status: 'todo', owner: 'Marta Queiroz', due: 3 },
  { id: 't4', title: tr('Review the December crew schedule', 'Revisar escala da tripulação de dezembro'), tag: 'Flight', status: 'doing', owner: 'Lia Monteiro', due: 2 },
  { id: 't5', title: tr('Change the main gear tire, PR-RTB', 'Trocar pneu do trem principal, PR-RTB'), tag: 'Maintenance', status: 'doing', owner: 'Caio Fontes', due: 0, urgent: true },
  { id: 't6', title: tr('Adjust the fare of the GRU to SCL route', 'Ajustar tarifa da rota GRU para SCL'), tag: 'Flight', status: 'doing', owner: 'Helena Prado', due: 5 },
  { id: 't7', title: tr('Send the Hotel Serra Alta vouchers', 'Enviar vouchers do Hotel Serra Alta'), tag: 'Hotel', status: 'done', owner: 'Bruna Leal', due: -1 },
  { id: 't8', title: tr('Finish the on time report', 'Fechar relatório de pontualidade'), tag: 'Flight', status: 'done', owner: 'Davi Rangel', due: -2 },
]

export const TASK_COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: tr('To do', 'A fazer') },
  { id: 'doing', label: tr('In progress', 'Em andamento') },
  { id: 'done', label: tr('Done', 'Feito') },
]

export const TASK_TAGS: TaskTag[] = ['Flight', 'Hotel', 'Customer', 'Maintenance']

export const NOTICES = [
  { id: 'n1', title: tr('RT 317 is 40 min late', 'RT 317 atrasou 40 min'), text: tr('Bad weather in Brasília, new departure at 14:20.', 'Tempo fechado em Brasília, nova partida às 14:20.'), time: tr('6 min ago', 'há 6 min'), tone: 'coral' as const },
  { id: 'n2', title: tr('Group confirmed in Lisbon', 'Grupo confirmado em Lisboa'), text: tr('42 people at Hotel Miradouro, December 3 to 9.', '42 pessoas no Hotel Miradouro, 3 a 9 de dezembro.'), time: tr('28 min ago', 'há 28 min'), tone: 'primary' as const },
  { id: 'n3', title: tr('Load factor goal reached', 'Meta de ocupação batida'), text: tr('The network closed the week at 86.4%.', 'A malha fechou a semana com 86,4%.'), time: tr('2 h ago', 'há 2 h'), tone: 'amber' as const },
]

export const ACTIVITY = [
  { id: 'a1', title: tr('Changed the gate of RT 508', 'Mudou o portão do RT 508'), text: tr('From B09 to B12.', 'De B09 para B12.'), time: '10:42', tone: 'primary' as const },
  { id: 'a2', title: tr('Opened a delay notice', 'Abriu um aviso de atraso'), text: tr('RT 317, bad weather in Brasília.', 'RT 317, tempo fechado em Brasília.'), time: '09:15', tone: 'coral' as const },
  { id: 'a3', title: tr('Approved 12 group bookings', 'Aprovou 12 reservas em grupo'), time: tr('yesterday', 'ontem'), tone: 'primary' as const },
  { id: 'a4', title: tr('Joined the team', 'Entrou na equipe'), time: tr('Mar 3', '3 mar'), tone: 'neutral' as const },
]

export const PLANS = [
  { value: 'essential' as const, label: tr('Essential', 'Essencial'), hint: tr('Up to 10 people, 1 base', 'Até 10 pessoas, 1 base'), price: 'R$ 490' },
  { value: 'team' as const, label: tr('Team', 'Equipe'), hint: tr('Up to 40 people, 4 bases', 'Até 40 pessoas, 4 bases'), price: fig('R$ 1,290') },
  { value: 'network' as const, label: tr('Network', 'Rede'), hint: tr('No limit of people and bases', 'Pessoas e bases sem limite'), price: fig('R$ 3,900') },
]

export const USAGE = [
  { label: 'Jun', value: 31 },
  { label: 'Jul', value: 38 },
  { label: tr('Aug', 'Ago'), value: 35 },
  { label: tr('Sep', 'Set'), value: 44 },
  { label: tr('Oct', 'Out'), value: 52 },
  { label: 'Nov', value: 61 },
]

export const STORAGE = [
  { label: 'Vouchers', value: 46, color: 'var(--bz-primary-700)' },
  { label: tr('Reports', 'Relatórios'), value: 28, color: 'var(--bz-primary-400)' },
  { label: tr('Attachments', 'Anexos'), value: 18, color: '#f1c04f' },
  { label: tr('Others', 'Outros'), value: 8, color: '#ef7f68' },
]

export const SESSIONS = [
  { id: 's1', device: 'MacBook Pro, Chrome', place: tr('São Paulo, this device', 'São Paulo, este aparelho'), current: true },
  { id: 's2', device: tr('iPhone 15, Rota app', 'iPhone 15, app Rota'), place: tr('São Paulo, 2 h ago', 'São Paulo, há 2 h'), current: false },
  { id: 's3', device: 'Windows, Edge', place: tr('Recife, 3 days ago', 'Recife, há 3 dias'), current: false },
]

export const FAQ = [
  {
    id: 'f1',
    title: tr('How do I invite someone to the team?', 'Como convido alguém para a equipe?'),
    content: tr('Open the Team screen and click Invite person. The invite is good for 7 days and the person joins with the access you choose.', 'Abra a tela Equipe e clique em Convidar pessoa. O convite vale por 7 dias e a pessoa entra com o acesso que você escolher.'),
  },
  {
    id: 'f2',
    title: tr('Can I change the plan in the middle of the month?', 'Posso mudar de plano no meio do mês?'),
    content: tr('Yes. The change works right away and the price of the month is adjusted for the days left.', 'Pode. A troca vale na hora e o valor do mês é ajustado pelos dias que faltam.'),
  },
  {
    id: 'f3',
    title: tr('Who gets the delay notifications?', 'Quem recebe os avisos de atraso?'),
    content: tr('Everyone in Operations at the base of the flight, plus who turned on this notification in Settings, Notifications.', 'Todo mundo da área de Operações da base do voo, mais quem ligou esse aviso em Ajustes, Notificações.'),
  },
  {
    id: 'f4',
    title: tr('How do I export the bookings?', 'Como exporto as reservas?'),
    content: tr('On the Bookings screen, use the Export button. The file is a CSV with the filters that are on.', 'Na tela Reservas, use o botão Exportar. O arquivo sai em CSV com os filtros que estiverem ligados.'),
  },
]

/** Average boarding time every half hour, in minutes. After now it is forecast. */
const BOARD = [3, 6, 3, 3, 42, 28, 6, 3, 3, 5, 9, 6, 14, 19, 31, 41, 53, 66, 74, 59, 31, 22, 4, 3, 6, 3, 16, 3, 5, 3, 4, 3, 5, 3, 19, 21, 3, 4, 3, 4, 3, 5, 3, 3, 15, 3, 4, 3]
export const BOARDING = BOARD.map((value, i) => ({
  value,
  label: `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`,
  alert: i === 14 || i === 19,
  live: i >= 19 && i <= 21,
  expected: i === 19 ? 70 : i === 20 ? 69 : i === 21 ? 70 : undefined,
}))
export const BOARDING_TICKS = [0, 6, 12, 18, 24, 30, 36, 42, 48].map((at) => ({ at, label: String(at / 2).padStart(2, '0') }))
