// Dados inventados das telas Equipe, Tarefas e Ajustes.

export type Area = 'Operações' | 'Atendimento' | 'Receita' | 'Manutenção'
export type Access = 'admin' | 'editor' | 'leitor'
export type MemberStatus = 'ativo' | 'ausente' | 'convidado'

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
  m(1, 'Lia Monteiro', 'Operações', 'GRU', 'admin', 'ativo', 'agora', 7),
  m(2, 'Nuno Barreto', 'Operações', 'GRU', 'editor', 'ativo', 'há 4 min', 5),
  m(3, 'Isabel Costa', 'Receita', 'GRU', 'editor', 'ativo', 'há 12 min', 3),
  m(4, 'Caio Fontes', 'Manutenção', 'REC', 'editor', 'ausente', 'ontem', 9),
  m(5, 'Marta Queiroz', 'Atendimento', 'REC', 'leitor', 'ativo', 'há 1 h', 2),
  m(6, 'Davi Rangel', 'Operações', 'BSB', 'editor', 'ativo', 'há 20 min', 4),
  m(7, 'Helena Prado', 'Receita', 'GRU', 'admin', 'ativo', 'há 2 h', 6),
  m(8, 'Otto Siqueira', 'Manutenção', 'GRU', 'leitor', 'convidado', 'nunca', 0),
  m(9, 'Bruna Leal', 'Atendimento', 'SSA', 'editor', 'ativo', 'há 35 min', 8),
  m(10, 'Enzo Tavares', 'Operações', 'REC', 'leitor', 'ausente', 'há 3 dias', 1),
  m(11, 'Clara Duarte', 'Atendimento', 'GRU', 'editor', 'ativo', 'há 8 min', 5),
  m(12, 'Ravi Moura', 'Receita', 'BSB', 'leitor', 'convidado', 'nunca', 0),
  m(13, 'Sofia Brandt', 'Operações', 'SSA', 'editor', 'ativo', 'há 50 min', 3),
  m(14, 'Tiago Arantes', 'Manutenção', 'REC', 'editor', 'ativo', 'há 1 h', 11),
  m(15, 'Yara Pimentel', 'Atendimento', 'GRU', 'leitor', 'ativo', 'há 3 h', 2),
  m(16, 'Igor Sarmento', 'Operações', 'GRU', 'editor', 'ausente', 'há 2 dias', 4),
  m(17, 'Lara Teles', 'Receita', 'SSA', 'editor', 'ativo', 'há 15 min', 6),
  m(18, 'Paulo Vidal', 'Manutenção', 'BSB', 'leitor', 'convidado', 'nunca', 0),
  m(19, 'Nina Azevedo', 'Atendimento', 'REC', 'editor', 'ativo', 'há 27 min', 7),
  m(20, 'Hugo Castilho', 'Operações', 'BSB', 'admin', 'ativo', 'há 6 min', 5),
  m(21, 'Alice Rezende', 'Receita', 'GRU', 'leitor', 'ativo', 'há 4 h', 1),
  m(22, 'Breno Galvão', 'Manutenção', 'SSA', 'editor', 'ativo', 'há 1 h', 8),
  m(23, 'Dora Lins', 'Atendimento', 'BSB', 'leitor', 'ausente', 'há 5 dias', 0),
]

export const ACCESS_LABEL: Record<Access, string> = { admin: 'Administra', editor: 'Edita', leitor: 'Só lê' }

export type TaskStatus = 'fazer' | 'andamento' | 'feito'
export type TaskTag = 'Voo' | 'Hotel' | 'Cliente' | 'Manutenção'

export type Task = {
  id: string
  title: string
  tag: TaskTag
  status: TaskStatus
  owner: string
  /** Prazo em dias contados a partir de hoje. */
  due: number
  urgent?: boolean
}

export const TASKS: Task[] = [
  { id: 't1', title: 'Remarcar passageiros do RT 317', tag: 'Voo', status: 'fazer', owner: 'Nuno Barreto', due: 0, urgent: true },
  { id: 't2', title: 'Confirmar bloqueio de quartos em Lisboa', tag: 'Hotel', status: 'fazer', owner: 'Isabel Costa', due: 1 },
  { id: 't3', title: 'Responder grupo de 42 pessoas para Recife', tag: 'Cliente', status: 'fazer', owner: 'Marta Queiroz', due: 3 },
  { id: 't4', title: 'Revisar escala da tripulação de dezembro', tag: 'Voo', status: 'andamento', owner: 'Lia Monteiro', due: 2 },
  { id: 't5', title: 'Trocar pneu do trem principal, PR-RTB', tag: 'Manutenção', status: 'andamento', owner: 'Caio Fontes', due: 0, urgent: true },
  { id: 't6', title: 'Ajustar tarifa da rota GRU para SCL', tag: 'Voo', status: 'andamento', owner: 'Helena Prado', due: 5 },
  { id: 't7', title: 'Enviar vouchers do Hotel Serra Alta', tag: 'Hotel', status: 'feito', owner: 'Bruna Leal', due: -1 },
  { id: 't8', title: 'Fechar relatório de pontualidade', tag: 'Voo', status: 'feito', owner: 'Davi Rangel', due: -2 },
]

export const TASK_COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'fazer', label: 'A fazer' },
  { id: 'andamento', label: 'Em andamento' },
  { id: 'feito', label: 'Feito' },
]

export const TASK_TAGS: TaskTag[] = ['Voo', 'Hotel', 'Cliente', 'Manutenção']

export const NOTICES = [
  { id: 'n1', title: 'RT 317 atrasou 40 min', text: 'Tempo fechado em Brasília, nova partida às 14:20.', time: 'há 6 min', tone: 'coral' as const },
  { id: 'n2', title: 'Grupo confirmado em Lisboa', text: '42 pessoas no Hotel Miradouro, 3 a 9 de dezembro.', time: 'há 28 min', tone: 'primary' as const },
  { id: 'n3', title: 'Meta de ocupação batida', text: 'A malha fechou a semana com 86,4%.', time: 'há 2 h', tone: 'amber' as const },
]

export const ACTIVITY = [
  { id: 'a1', title: 'Mudou o portão do RT 508', text: 'De B09 para B12.', time: '10:42', tone: 'primary' as const },
  { id: 'a2', title: 'Abriu um aviso de atraso', text: 'RT 317, tempo fechado em Brasília.', time: '09:15', tone: 'coral' as const },
  { id: 'a3', title: 'Aprovou 12 reservas em grupo', time: 'ontem', tone: 'primary' as const },
  { id: 'a4', title: 'Entrou na equipe', time: '3 mar', tone: 'neutral' as const },
]

export const PLANS = [
  { value: 'essencial' as const, label: 'Essencial', hint: 'Até 10 pessoas, 1 base', price: 'R$ 490' },
  { value: 'equipe' as const, label: 'Equipe', hint: 'Até 40 pessoas, 4 bases', price: 'R$ 1.290' },
  { value: 'rede' as const, label: 'Rede', hint: 'Pessoas e bases sem limite', price: 'R$ 3.900' },
]

export const USAGE = [
  { label: 'Jun', value: 31 },
  { label: 'Jul', value: 38 },
  { label: 'Ago', value: 35 },
  { label: 'Set', value: 44 },
  { label: 'Out', value: 52 },
  { label: 'Nov', value: 61 },
]

export const STORAGE = [
  { label: 'Vouchers', value: 46, color: 'var(--bz-primary-700)' },
  { label: 'Relatórios', value: 28, color: 'var(--bz-primary-400)' },
  { label: 'Anexos', value: 18, color: '#f1c04f' },
  { label: 'Outros', value: 8, color: '#ef7f68' },
]

export const SESSIONS = [
  { id: 's1', device: 'MacBook Pro, Chrome', place: 'São Paulo, este aparelho', current: true },
  { id: 's2', device: 'iPhone 15, app Rota', place: 'São Paulo, há 2 h', current: false },
  { id: 's3', device: 'Windows, Edge', place: 'Recife, há 3 dias', current: false },
]

export const FAQ = [
  {
    id: 'f1',
    title: 'Como convido alguém para a equipe?',
    content: 'Abra a tela Equipe e clique em Convidar pessoa. O convite vale por 7 dias e a pessoa entra com o acesso que você escolher.',
  },
  {
    id: 'f2',
    title: 'Posso mudar de plano no meio do mês?',
    content: 'Pode. A troca vale na hora e o valor do mês é ajustado pelos dias que faltam.',
  },
  {
    id: 'f3',
    title: 'Quem recebe os avisos de atraso?',
    content: 'Todo mundo da área de Operações da base do voo, mais quem ligou esse aviso em Ajustes, Notificações.',
  },
  {
    id: 'f4',
    title: 'Como exporto as reservas?',
    content: 'Na tela Reservas, use o botão Exportar. O arquivo sai em CSV com os filtros que estiverem ligados.',
  },
]

/** Tempo médio de embarque a cada meia hora, em minutos. Depois do agora é previsão. */
const BOARD = [3, 6, 3, 3, 42, 28, 6, 3, 3, 5, 9, 6, 14, 19, 31, 41, 53, 66, 74, 59, 31, 22, 4, 3, 6, 3, 16, 3, 5, 3, 4, 3, 5, 3, 19, 21, 3, 4, 3, 4, 3, 5, 3, 3, 15, 3, 4, 3]
export const BOARDING = BOARD.map((value, i) => ({
  value,
  label: `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`,
  alert: i === 14 || i === 19,
  live: i >= 19 && i <= 21,
  expected: i === 19 ? 70 : i === 20 ? 69 : i === 21 ? 70 : undefined,
}))
export const BOARDING_TICKS = [0, 6, 12, 18, 24, 30, 36, 42, 48].map((at) => ({ at, label: String(at / 2).padStart(2, '0') }))
