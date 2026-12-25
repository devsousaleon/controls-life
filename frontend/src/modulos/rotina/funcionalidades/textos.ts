import { formatarHorario } from '../../../compartilhado/funcionalidades/tempo'
import { progresso, type Momento, type Ocorrencia } from '../dominio/agenda'
import type { LembreteTarefa } from '../dominio/lembretes'
import type { Tarefa } from '../dominio/tipos'

export const MOMENTOS: Record<Momento, string> = {
  iniciada: 'Em andamento',
  concluida: 'Concluída',
  pulada: 'Pulada',
  agora: 'Agora',
  atrasada: 'Atrasada',
  'nao-feita': 'Não feita',
  'a-fazer': 'A fazer',
}

/** Dias da semana na ordem do calendário, com o número usado pelo JavaScript. */
export const DIAS_SEMANA = [
  { dia: 1, curto: 'Seg', nome: 'Segunda' },
  { dia: 2, curto: 'Ter', nome: 'Terça' },
  { dia: 3, curto: 'Qua', nome: 'Quarta' },
  { dia: 4, curto: 'Qui', nome: 'Quinta' },
  { dia: 5, curto: 'Sex', nome: 'Sexta' },
  { dia: 6, curto: 'Sáb', nome: 'Sábado' },
  { dia: 0, curto: 'Dom', nome: 'Domingo' },
]

export function horarioDaTarefa({ inicio, fim }: Pick<Tarefa, 'inicio' | 'fim'>): string {
  if (inicio === null) return 'Sem horário'
  return fim === null
    ? formatarHorario(inicio)
    : `${formatarHorario(inicio)} às ${formatarHorario(fim)}`
}

export function textoDoProgresso(ocorrencias: Ocorrencia[]): string {
  const { total, concluidas } = progresso(ocorrencias)
  if (total === 0) return 'Nenhuma tarefa'
  return `${concluidas} de ${total} ${total === 1 ? 'concluída' : 'concluídas'}`
}

/** Quanto foi feito em uma semana ou mês, contando só até hoje. */
export function textoDoPeriodo({ total, concluidas }: { total: number; concluidas: number }): string {
  if (total === 0) return 'Nenhuma tarefa até hoje neste período'
  return `${Math.round((concluidas / total) * 100)}% concluído até hoje (${concluidas} de ${total})`
}

export function textoDoLembrete({ tipo, tarefa, inicio }: LembreteTarefa) {
  return tipo === 'antes'
    ? { titulo: `${tarefa.nome} às ${formatarHorario(inicio)}`, texto: 'Começa em poucos minutos.' }
    : { titulo: `Agora: ${tarefa.nome}`, texto: horarioDaTarefa(tarefa) }
}
