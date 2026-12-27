import { dataDaChave, diaDaSemana, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import type { Agenda, Rotina, Situacao, Tarefa } from './tipos'

/** Uma tarefa em um dia específico. */
export interface Ocorrencia {
  tarefa: Tarefa
  data: string
  situacao: Situacao | null
  /** Ids das subtarefas já concluídas neste dia. */
  feitas: string[]
}

/** Tempo considerado para tarefas sem horário de término. */
export const DURACAO_PADRAO = 60

export const repete = (tarefa: Pick<Tarefa, 'diasSemana' | 'cadencia'>) =>
  tarefa.diasSemana.length > 0 || tarefa.cadencia !== null

// O arredondamento absorve a hora a mais ou a menos do horário de verão.
const diasEntre = (de: string, ate: string) =>
  Math.round((dataDaChave(ate).getTime() - dataDaChave(de).getTime()) / 86_400_000)

function naCadencia({ cadencia, diasSemana, data: comeco }: Tarefa, data: string): boolean {
  if (!cadencia) return diasSemana.includes(diaDaSemana(data))
  if (cadencia.tipo === 'intervalo') return diasEntre(comeco, data) % cadencia.dias === 0
  // Dia 31 em um mês mais curto vale para o último dia dele.
  const [ano = 0, mes = 1, dia = 1] = data.split('-').map(Number)
  return dia === Math.min(cadencia.dia, new Date(ano, mes, 0).getDate())
}

/** Se a tarefa cai no dia, sem considerar se a rotina dela está desligada. */
export function ocorreEm(tarefa: Tarefa, data: string): boolean {
  if (!repete(tarefa)) return tarefa.data === data
  return (
    data >= tarefa.data &&
    (tarefa.ate === null || data < tarefa.ate) &&
    naCadencia(tarefa, data) &&
    !tarefa.excecoes.includes(data)
  )
}

/** Cobre o maior intervalo que pode ser escolhido entre duas ocorrências. */
const BUSCA = 400

/** Primeiro dia, a partir de `desde`, em que a tarefa acontece. */
export function proximaOcorrencia(tarefa: Tarefa, desde: string): string | null {
  if (!repete(tarefa)) return tarefa.data >= desde ? tarefa.data : null
  let dia = tarefa.data > desde ? tarefa.data : desde
  for (let i = 0; i < BUSCA && (tarefa.ate === null || dia < tarefa.ate); i++) {
    if (ocorreEm(tarefa, dia)) return dia
    dia = somarDias(dia, 1)
  }
  return null
}

const pausadaEm = (rotina: Rotina | undefined, data: string) =>
  Boolean(rotina?.pausas.some(({ de, ate }) => data >= de && (ate === null || data < ate)))

/** Tarefas de um dia por ordem de horário; as sem horário ficam no fim. */
export function tarefasDoDia(
  { tarefas, situacoes, subtarefasFeitas, rotinas }: Agenda,
  data: string,
): Ocorrencia[] {
  return tarefas
    .filter((tarefa) => ocorreEm(tarefa, data))
    .map((tarefa) => ({
      tarefa,
      data,
      situacao: situacoes[data]?.[tarefa.id] ?? null,
      feitas: subtarefasFeitas[data]?.[tarefa.id] ?? [],
    }))
    .filter(
      // O que já foi respondido continua no dia, mesmo que a rotina seja desligada depois.
      ({ tarefa, situacao }) =>
        situacao !== null || !pausadaEm(rotinas.find((r) => r.id === tarefa.rotinaId), data),
    )
    .sort(
      ({ tarefa: a }, { tarefa: b }) =>
        (a.inicio ?? 1440) - (b.inicio ?? 1440) || a.nome.localeCompare(b.nome, 'pt-BR'),
    )
}

/** Tarefas que ainda dependem da pessoa. */
export const pendentes = (ocorrencias: Ocorrencia[]) =>
  ocorrencias.filter((o) => o.situacao === null || o.situacao === 'iniciada')

/** Tarefas avulsas de dias anteriores que ficaram sem conclusão, da mais recente para a mais antiga. */
export function ficaramParaTras(agenda: Agenda, hoje: string): Ocorrencia[] {
  const tarefas = agenda.tarefas.filter((t) => !repete(t) && t.data < hoje)
  const dias = [...new Set(tarefas.map((t) => t.data))].sort().reverse()
  return dias.flatMap((dia) => pendentes(tarefasDoDia({ ...agenda, tarefas }, dia)))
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
