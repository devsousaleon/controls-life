import { normalizar } from '../../../compartilhado/funcionalidades/normalizar'
import { diaDaSemana, somarDias } from '../../../compartilhado/funcionalidades/tempo'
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

/** Progresso somado de vários dias. Os que ainda não chegaram ficam de fora. */
export const progressoDoPeriodo = (agenda: Agenda, dias: string[], hoje: string) =>
  progresso(dias.filter((dia) => dia <= hoje).flatMap((dia) => tarefasDoDia(agenda, dia)))

/** Dia mais próximo em que a tarefa acontece: o próximo, a partir de hoje, ou o último que passou. */
export function diaMaisProximo(tarefa: Tarefa, hoje: string): string | null {
  if (tarefa.diasSemana.length === 0) return tarefa.data
  const procurar = (inicio: string, passo: 1 | -1) => {
    for (let i = 0, dia = inicio; i < 366; i++, dia = somarDias(dia, passo)) {
      if (ocorreEm(tarefa, dia)) return dia
    }
    return null
  }
  return (
    procurar(tarefa.data > hoje ? tarefa.data : hoje, 1) ??
    procurar(tarefa.ate !== null && tarefa.ate < hoje ? tarefa.ate : hoje, -1)
  )
}

export interface TarefaEncontrada {
  tarefa: Tarefa
  data: string
}

/** Tarefas com o texto no nome: primeiro as próximas, depois as que já passaram. */
export function buscarTarefas({ tarefas }: Agenda, texto: string, hoje: string): TarefaEncontrada[] {
  const procurado = normalizar(texto)
  if (!procurado) return []
  const encontradas = tarefas
    .filter((tarefa) => normalizar(tarefa.nome).includes(procurado))
    .flatMap((tarefa) => {
      const data = diaMaisProximo(tarefa, hoje)
      return data ? [{ tarefa, data }] : []
    })
    .sort((a, b) => a.data.localeCompare(b.data))
  return [
    ...encontradas.filter(({ data }) => data >= hoje),
    ...encontradas.filter(({ data }) => data < hoje).reverse(),
  ]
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
