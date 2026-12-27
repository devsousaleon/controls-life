import { repete } from './agenda'
import type { Agenda, CamposTarefa, Escopo, PorDia, Situacao, Tarefa } from './tipos'

const criar = (id: string, campos: CamposTarefa): Tarefa => ({ ...campos, id, excecoes: [] })

const SEM_REPETIR = { diasSemana: [], cadencia: null, ate: null }

/** Passa os registros dos dias escolhidos para outro id; com null, apaga. */
function passar<T>(
  registros: PorDia<T>,
  de: string,
  para: string | null,
  vale: (data: string) => boolean,
): PorDia<T> {
  return Object.fromEntries(
    Object.entries(registros).map(([data, doDia]) => {
      const { [de]: registro, ...resto } = doDia
      if (registro === undefined || !vale(data)) return [data, doDia]
      return [data, para ? { ...resto, [para]: registro } : resto]
    }),
  )
}

/** Leva a situação e as subtarefas concluídas junto com a tarefa. */
const transferir = (
  { situacoes, subtarefasFeitas }: Agenda,
  de: string,
  para: string | null,
  vale: (data: string) => boolean,
) => ({
  situacoes: passar(situacoes, de, para, vale),
  subtarefasFeitas: passar(subtarefasFeitas, de, para, vale),
})

const trocar = (tarefas: Tarefa[], nova: Tarefa) =>
  tarefas.map((tarefa) => (tarefa.id === nova.id ? nova : tarefa))

export function adicionar(agenda: Agenda, id: string, campos: CamposTarefa): Agenda {
  return { ...agenda, tarefas: [...agenda.tarefas, criar(id, campos)] }
}

/**
 * Altera uma tarefa a partir da ocorrência de `data`. Em tarefas que se repetem, os dias
 * anteriores ficam como estavam: a mudança vira uma tarefa nova, com `novoId`.
 */
export function editar(
  agenda: Agenda,
  alvo: { id: string; data: string; escopo: Escopo },
  campos: CamposTarefa,
  novoId: string,
): Agenda {
  const { id, data, escopo } = alvo
  const { tarefas } = agenda
  const atual = tarefas.find((tarefa) => tarefa.id === id)
  if (!atual) return agenda

  if (!repete(atual)) {
    return {
      ...agenda,
      tarefas: trocar(tarefas, criar(id, campos)),
      ...(campos.data !== atual.data && transferir(agenda, id, null, () => true)),
    }
  }

  if (escopo === 'dia') {
    const avulsa = criar(novoId, { ...campos, ...SEM_REPETIR, data })
    const original = { ...atual, excecoes: [...atual.excecoes, data] }
    return {
      ...agenda,
      tarefas: [...trocar(tarefas, original), avulsa],
      ...transferir(agenda, id, novoId, (dia) => dia === data),
    }
  }

  if (data <= atual.data) {
    return { ...agenda, tarefas: trocar(tarefas, { ...atual, ...campos, data: atual.data }) }
  }

  const continuacao: Tarefa = {
    ...criar(novoId, { ...campos, data }),
    excecoes: atual.excecoes.filter((dia) => dia >= data),
  }
  return {
    ...agenda,
    tarefas: [...trocar(tarefas, { ...atual, ate: data }), continuacao],
    ...transferir(agenda, id, novoId, (dia) => dia >= data),
  }
}

/**
 * Passa a tarefa de um dia para outro. Se ela se repete, só essa ocorrência muda e vira uma
 * tarefa avulsa, com `novoId`. As subtarefas concluídas vão junto; a situação recomeça.
 */
export function mover(
  agenda: Agenda,
  { id, de, para }: { id: string; de: string; para: string },
  novoId: string,
): Agenda {
  const atual = agenda.tarefas.find((tarefa) => tarefa.id === id)
  if (!atual || de === para) return agenda
  const serie = repete(atual)
  const destino = serie ? novoId : id
  const movida = criar(destino, { ...atual, ...SEM_REPETIR, data: para })
  const feitas = agenda.subtarefasFeitas[de]?.[id]
  const { situacoes, subtarefasFeitas } = transferir(agenda, id, null, (dia) => dia === de)
  return {
    ...agenda,
    tarefas: serie
      ? [...trocar(agenda.tarefas, { ...atual, excecoes: [...atual.excecoes, de] }), movida]
      : trocar(agenda.tarefas, movida),
    situacoes,
    subtarefasFeitas: feitas
      ? { ...subtarefasFeitas, [para]: { ...subtarefasFeitas[para], [destino]: feitas } }
      : subtarefasFeitas,
  }
}

export function excluir(
  agenda: Agenda,
  { id, data, escopo }: { id: string; data: string; escopo: Escopo },
): Agenda {
  const { tarefas } = agenda
  const atual = tarefas.find((tarefa) => tarefa.id === id)
  if (!atual) return agenda

  if (!repete(atual) || (escopo === 'diante' && data <= atual.data)) {
    return {
      ...agenda,
      tarefas: tarefas.filter((tarefa) => tarefa.id !== id),
      ...transferir(agenda, id, null, () => true),
    }
  }
  return escopo === 'dia'
    ? {
        ...agenda,
        tarefas: trocar(tarefas, { ...atual, excecoes: [...atual.excecoes, data] }),
        ...transferir(agenda, id, null, (dia) => dia === data),
      }
    : {
        ...agenda,
        tarefas: trocar(tarefas, { ...atual, ate: data }),
        ...transferir(agenda, id, null, (dia) => dia >= data),
      }
}

export function alternarSubtarefa(
  agenda: Agenda,
  id: string,
  data: string,
  subtarefa: string,
): Agenda {
  const doDia = agenda.subtarefasFeitas[data] ?? {}
  const feitas = doDia[id] ?? []
  const novas = feitas.includes(subtarefa)
    ? feitas.filter((feita) => feita !== subtarefa)
    : [...feitas, subtarefa]
  return {
    ...agenda,
    subtarefasFeitas: { ...agenda.subtarefasFeitas, [data]: { ...doDia, [id]: novas } },
  }
}

/** Marca a situação de uma tarefa em um dia; com null, volta a ficar pendente. */
export function marcar(
  agenda: Agenda,
  id: string,
  data: string,
  situacao: Situacao | null,
): Agenda {
  const { [id]: _, ...resto } = agenda.situacoes[data] ?? {}
  return {
    ...agenda,
    situacoes: { ...agenda.situacoes, [data]: situacao ? { ...resto, [id]: situacao } : resto },
  }
}
