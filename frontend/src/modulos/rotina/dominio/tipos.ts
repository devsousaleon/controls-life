/** Repetições que não seguem os dias da semana. O intervalo conta a partir do dia de início. */
export type Cadencia = { tipo: 'mensal'; dia: number } | { tipo: 'intervalo'; dias: number }

export interface Subtarefa {
  id: string
  nome: string
}

/** O que a pessoa define sobre uma tarefa. Horários em minutos desde a meia-noite. */
export interface CamposTarefa {
  nome: string
  /** Dia da tarefa ou, se ela se repete, dia em que a repetição começa. */
  data: string
  inicio: number | null
  fim: number | null
  /** Dias da semana em que se repete, de 0 (domingo) a 6. */
  diasSemana: number[]
  /** Outra forma de repetir. Sem ela e sem dias da semana, a tarefa acontece uma vez. */
  cadencia: Cadencia | null
  /** Primeiro dia em que a repetição deixa de valer. */
  ate: string | null
  categoriaId: string | null
  rotinaId: string | null
  /** Falso para uma tarefa que não deve avisar. */
  lembrar: boolean
  notas: string
  subtarefas: Subtarefa[]
}

export interface Tarefa extends CamposTarefa {
  id: string
  /** Dias retirados da repetição. */
  excecoes: string[]
}

export type Situacao = 'iniciada' | 'concluida' | 'pulada'

/** Um valor por dia e por id da tarefa. */
export type PorDia<T> = Record<string, Record<string, T>>

/** Sem registro, a tarefa está pendente. */
export type Situacoes = PorDia<Situacao>

/** Período em que a rotina ficou desligada: de `de` até a véspera de `ate`. Null: ainda está. */
export interface Pausa {
  de: string
  ate: string | null
}

/** Conjunto de tarefas que pode ser ligado e desligado de uma vez. */
export interface Rotina {
  id: string
  nome: string
  pausas: Pausa[]
  /** Some das telas, mas as pausas continuam explicando os dias passados. */
  removida: boolean
}

export interface Agenda {
  tarefas: Tarefa[]
  situacoes: Situacoes
  /** Ids das subtarefas concluídas. */
  subtarefasFeitas: PorDia<string[]>
  rotinas: Rotina[]
}

export const CORES_CATEGORIA = ['verde', 'azul', 'roxo', 'rosa', 'laranja', 'amarelo'] as const
export type CorCategoria = (typeof CORES_CATEGORIA)[number]

export interface Categoria {
  id: string
  nome: string
  cor: CorCategoria
}

export interface PreferenciasLembrete {
  naHora: boolean
  antes: boolean
  resumo: boolean
  /** Minutos de antecedência do aviso "antes". */
  antecedencia: number
  /** Minutos até o lembrete voltar depois de adiado. */
  adiar: number
  /** Minuto do dia em que o resumo é enviado. */
  horaResumo: number
}

export interface DadosRotina extends Agenda {
  categorias: Categoria[]
  preferencias: PreferenciasLembrete
  /** Minuto em que cada lembrete adiado deve voltar. */
  adiamentos: Record<string, number>
  lembretesEnviados: string[]
}

export const DADOS_INICIAIS: DadosRotina = {
  tarefas: [],
  situacoes: {},
  subtarefasFeitas: {},
  rotinas: [],
  categorias: [
    { id: 'saude', nome: 'Saúde', cor: 'verde' },
    { id: 'estudo', nome: 'Estudo', cor: 'roxo' },
    { id: 'casa', nome: 'Casa', cor: 'laranja' },
    { id: 'trabalho', nome: 'Trabalho', cor: 'azul' },
  ],
  preferencias: { naHora: true, antes: true, resumo: false, antecedencia: 10, adiar: 10, horaResumo: 7 * 60 },
  adiamentos: {},
  lembretesEnviados: [],
}

/** Alcance de uma mudança em tarefa que se repete. */
export type Escopo = 'dia' | 'diante'
