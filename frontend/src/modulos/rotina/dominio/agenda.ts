import { diaDaSemana } from '../../../compartilhado/funcionalidades/tempo'
import type { Agenda, Situacao, Tarefa } from './tipos'

/** Uma tarefa em um dia específico. */
export interface Ocorrencia {
  tarefa: Tarefa
  data: string
  situacao: Situacao | null
}

/** Tempo considerado para tarefas sem horário de término. */
export const DURACAO_PADRAO = 60

export function ocorreEm(tarefa: Tarefa, data: string): boolean {
  if (tarefa.diasSemana.length === 0) return tarefa.data === data
  return (
    data >= tarefa.data &&
    (tarefa.ate === null || data < tarefa.ate) &&
    tarefa.diasSemana.includes(diaDaSemana(data)) &&
    !tarefa.excecoes.includes(data)
  )
}

/** Tarefas de um dia por ordem de horário; as sem horário ficam no fim. */
export function tarefasDoDia({ tarefas, situacoes }: Agenda, data: string): Ocorrencia[] {
  return tarefas
    .filter((tarefa) => ocorreEm(tarefa, data))
    .sort((a, b) => (a.inicio ?? 1440) - (b.inicio ?? 1440) || a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((tarefa) => ({ tarefa, data, situacao: situacoes[data]?.[tarefa.id] ?? null }))
}

/** Tarefas puladas não entram na conta. */
export function progresso(ocorrencias: Ocorrencia[]) {
  const validas = ocorrencias.filter((o) => o.situacao !== 'pulada')
  return {
    total: validas.length,
    concluidas: validas.filter((o) => o.situacao === 'concluida').length,
  }
}

export const fimEfetivo = (tarefa: Tarefa, inicio: number) => tarefa.fim ?? inicio + DURACAO_PADRAO

export type Momento = Situacao | 'agora' | 'atrasada' | 'nao-feita' | 'a-fazer'

/** Como a tarefa deve ser apresentada neste instante. */
export function momentoDa(
  { tarefa, data, situacao }: Ocorrencia,
  agora: { dia: string; minutos: number },
): Momento {
  if (situacao === 'concluida' || situacao === 'pulada') return situacao
  if (data < agora.dia) return 'nao-feita'
  if (data > agora.dia) return 'a-fazer'
  if (situacao) return situacao
  if (tarefa.inicio === null || agora.minutos < tarefa.inicio) return 'a-fazer'
  return agora.minutos < fimEfetivo(tarefa, tarefa.inicio) ? 'agora' : 'atrasada'
}
