/** O que a pessoa define sobre uma tarefa. Horários em minutos desde a meia-noite. */
export interface CamposTarefa {
  nome: string
  /** Dia da tarefa ou, se ela se repete, dia em que a repetição começa. */
  data: string
  inicio: number | null
  fim: number | null
  /** Dias da semana em que se repete, de 0 (domingo) a 6. Vazio: acontece uma vez. */
  diasSemana: number[]
}

export interface Tarefa extends CamposTarefa {
  id: string
  /** Primeiro dia em que a repetição deixa de valer. */
  ate: string | null
  /** Dias retirados da repetição. */
  excecoes: string[]
}

export type Situacao = 'iniciada' | 'concluida' | 'pulada'

/** Situação por dia e por id da tarefa. Sem registro, a tarefa está pendente. */
export type Situacoes = Record<string, Record<string, Situacao>>

export interface Agenda {
  tarefas: Tarefa[]
  situacoes: Situacoes
}

export interface PreferenciasLembrete {
  naHora: boolean
  antes: boolean
  resumo: boolean
}

export interface DadosRotina extends Agenda {
  preferencias: PreferenciasLembrete
  /** Minuto em que cada lembrete adiado deve voltar. */
  adiamentos: Record<string, number>
  lembretesEnviados: string[]
}

export const DADOS_INICIAIS: DadosRotina = {
  tarefas: [],
  situacoes: {},
  preferencias: { naHora: true, antes: true, resumo: false },
  adiamentos: {},
  lembretesEnviados: [],
}

/** Alcance de uma mudança em tarefa que se repete. */
export type Escopo = 'dia' | 'diante'
