import { proximaOcorrencia, repete } from './agenda'
import { adicionar, excluir } from './edicao'
import type { Agenda, CamposTarefa, Rotina, Tarefa } from './tipos'

export interface ModeloRotina {
  nome: string
  periodo: string
  diasSemana: number[]
  tarefas: { nome: string; inicio: number; fim: number }[]
}

const h = (horas: number, minutos = 0) => horas * 60 + minutos

export const MODELOS: ModeloRotina[] = [
  {
    nome: 'Dia de trabalho',
    periodo: 'segunda a sexta',
    diasSemana: [1, 2, 3, 4, 5],
    tarefas: [
      { nome: 'Café da manhã', inicio: h(7), fim: h(7, 30) },
      { nome: 'Almoço', inicio: h(12), fim: h(13) },
      { nome: 'Atividade física', inicio: h(18, 30), fim: h(19, 30) },
      { nome: 'Preparar o dia seguinte', inicio: h(22), fim: h(22, 20) },
    ],
  },
  {
    nome: 'Fim de semana',
    periodo: 'sábado e domingo',
    diasSemana: [0, 6],
    tarefas: [
      { nome: 'Arrumar a casa', inicio: h(9), fim: h(10, 30) },
      { nome: 'Tempo livre', inicio: h(15), fim: h(17) },
      { nome: 'Planejar a semana', inicio: h(19), fim: h(19, 30) },
    ],
  },
]

/** O que uma tarefa nova tem quando a pessoa só informa o essencial. */
export const camposIniciais = (nome: string, data: string): CamposTarefa => ({
  nome,
  data,
  inicio: null,
  fim: null,
  diasSemana: [],
  cadencia: null,
  ate: null,
  categoriaId: null,
  rotinaId: null,
  lembrar: true,
  notas: '',
  subtarefas: [],
})

export const ligada = ({ pausas }: Rotina) => !pausas.some(({ ate }) => ate === null)

/** Se a tarefa ainda pode acontecer de hoje em diante. */
const continua = (tarefa: Tarefa, hoje: string) =>
  repete(tarefa) ? tarefa.ate === null || tarefa.ate > hoje : tarefa.data >= hoje

const mudar = (agenda: Agenda, id: string, mudanca: (rotina: Rotina) => Rotina): Agenda => ({
  ...agenda,
  rotinas: agenda.rotinas.map((rotina) => (rotina.id === id ? mudanca(rotina) : rotina)),
})

export const criarRotina = (agenda: Agenda, id: string, nome: string): Agenda => ({
  ...agenda,
  rotinas: [...agenda.rotinas, { id, nome, pausas: [], removida: false }],
})

export const renomearRotina = (agenda: Agenda, id: string, nome: string) =>
  mudar(agenda, id, (rotina) => ({ ...rotina, nome }))

const religar = (rotina: Rotina, hoje: string): Rotina => ({
  ...rotina,
  pausas: rotina.pausas
    .map((pausa) => (pausa.ate === null ? { ...pausa, ate: hoje } : pausa))
    .filter(({ de, ate }) => ate === null || de < ate),
})

/** Desligar vale de hoje em diante: os dias passados continuam como foram. */
export const alternarRotina = (agenda: Agenda, id: string, hoje: string) =>
  mudar(agenda, id, (rotina) =>
    ligada(rotina)
      ? { ...rotina, pausas: [...rotina.pausas, { de: hoje, ate: null }] }
      : religar(rotina, hoje),
  )

/** As tarefas ficam soltas ou são encerradas hoje. O histórico dos dias passados não muda. */
export function removerRotina(
  agenda: Agenda,
  id: string,
  hoje: string,
  comTarefas: boolean,
): Agenda {
  const removida = mudar(agenda, id, (rotina) => ({ ...religar(rotina, hoje), removida: true }))
  if (!comTarefas) return removida
  return agenda.tarefas
    .filter((tarefa) => tarefa.rotinaId === id && continua(tarefa, hoje))
    .reduce(
      (atual, tarefa) => excluir(atual, { id: tarefa.id, data: hoje, escopo: 'diante' }),
      removida,
    )
}

/**
 * Cria a rotina de um modelo. As tarefas iguais que já existem e estão soltas entram nela, em vez
 * de serem duplicadas. Aplicar de novo só acrescenta o que faltar.
 */
export function aplicarModelo(
  agenda: Agenda,
  modelo: ModeloRotina,
  hoje: string,
  novoId: () => string,
): Agenda {
  const existente = agenda.rotinas.find((r) => !r.removida && r.nome === modelo.nome)
  const rotinaId = existente?.id ?? novoId()
  const inicial = existente ? agenda : criarRotina(agenda, rotinaId, modelo.nome)
  const emOutra = (tarefa: Tarefa) =>
    inicial.rotinas.some((r) => r.id === tarefa.rotinaId && r.id !== rotinaId && !r.removida)

  return modelo.tarefas.reduce((atual, nova) => {
    const igual = atual.tarefas.find(
      (t) => t.nome === nova.nome && repete(t) && continua(t, hoje) && !emOutra(t),
    )
    if (igual) {
      const tarefas = atual.tarefas.map((t) => (t.id === igual.id ? { ...t, rotinaId } : t))
      return { ...atual, tarefas }
    }
    const { diasSemana } = modelo
    const campos = { ...camposIniciais(nova.nome, hoje), ...nova, diasSemana, rotinaId }
    return adicionar(atual, novoId(), campos)
  }, inicial)
}

/** Tarefas da rotina que ainda vão acontecer, com o próximo dia de cada uma. */
export function tarefasDaRotina(agenda: Agenda, id: string, hoje: string) {
  return agenda.tarefas
    .filter((tarefa) => tarefa.rotinaId === id)
    .flatMap((tarefa) => {
      const proxima = proximaOcorrencia(tarefa, hoje)
      return proxima ? [{ tarefa, proxima }] : []
    })
    .sort((a, b) => (a.tarefa.inicio ?? 1440) - (b.tarefa.inicio ?? 1440))
}
