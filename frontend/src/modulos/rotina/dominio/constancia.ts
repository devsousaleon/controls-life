import { diasDoCalendario, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import { progresso, repete, tarefasDoDia } from './agenda'
import type { Agenda } from './tipos'

/** Até onde a sequência é contada. */
const MAXIMO_DIAS = 366

export interface DiaConstancia {
  data: string
  total: number
  concluidas: number
}

export function resultadoDoDia(agenda: Agenda, data: string): DiaConstancia {
  return { data, ...progresso(tarefasDoDia(agenda, data)) }
}

export const diaCompleto = ({ total, concluidas }: DiaConstancia) => total > 0 && concluidas === total

/**
 * Dias seguidos com todas as tarefas concluídas. Dias sem tarefas não contam nem interrompem, e
 * hoje só entra quando estiver completo.
 */
export function sequencia(agenda: Agenda, hoje: string): number {
  if (agenda.tarefas.length === 0) return 0
  const primeiro = agenda.tarefas.reduce((menor, t) => (t.data < menor ? t.data : menor), hoje)
  let dias = 0
  for (let i = 0, dia = hoje; i < MAXIMO_DIAS && dia >= primeiro; i++, dia = somarDias(dia, -1)) {
    const resultado = resultadoDoDia(agenda, dia)
    if (diaCompleto(resultado)) dias++
    else if (resultado.total > 0 && dia !== hoje) break
  }
  return dias
}

export interface ConstanciaTarefa {
  nome: string
  total: number
  concluidas: number
}

/** Quanto cada tarefa que se repete foi cumprida nos últimos dias. O que está pendente hoje não conta. */
export function constanciaPorTarefa(agenda: Agenda, hoje: string, dias = 30): ConstanciaTarefa[] {
  // Editar "deste dia em diante" cria outra tarefa; pelo nome, o histórico continua um só.
  const porNome = new Map<string, ConstanciaTarefa>()
  for (let i = 0; i < dias; i++) {
    const data = somarDias(hoje, -i)
    for (const { tarefa, situacao } of tarefasDoDia(agenda, data)) {
      if (!repete(tarefa) || situacao === 'pulada' || (data === hoje && situacao !== 'concluida')) continue
      const item = porNome.get(tarefa.nome) ?? { nome: tarefa.nome, total: 0, concluidas: 0 }
      item.total++
      if (situacao === 'concluida') item.concluidas++
      porNome.set(tarefa.nome, item)
    }
  }
  return [...porNome.values()].sort(
    (a, b) => b.concluidas / b.total - a.concluidas / a.total || a.nome.localeCompare(b.nome, 'pt-BR'),
  )
}

/** Semanas completas do mês "AAAA-MM", com o resultado de cada dia. */
export const mapaDoMes = (agenda: Agenda, mes: string): DiaConstancia[] =>
  diasDoCalendario(mes).map((data) => resultadoDoDia(agenda, data))
