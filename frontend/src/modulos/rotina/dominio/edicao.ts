import type { Agenda, CamposTarefa, Escopo, Situacao, Situacoes, Tarefa } from './tipos'

const criar = (id: string, campos: CamposTarefa): Tarefa => ({
  ...campos,
  id,
  ate: null,
  excecoes: [],
})

/** Passa as situações dos dias escolhidos para outro id; com null, apaga. */
function transferir(
  situacoes: Situacoes,
  de: string,
  para: string | null,
  vale: (data: string) => boolean,
): Situacoes {
  return Object.fromEntries(
    Object.entries(situacoes).map(([data, doDia]) => {
      const { [de]: situacao, ...resto } = doDia
      if (!situacao || !vale(data)) return [data, doDia]
      return [data, para ? { ...resto, [para]: situacao } : resto]
    }),
  )
}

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
  const atual = agenda.tarefas.find((tarefa) => tarefa.id === id)
  if (!atual) return agenda
  const { tarefas, situacoes } = agenda

  if (atual.diasSemana.length === 0) {
    return {
      tarefas: trocar(tarefas, criar(id, campos)),
      situacoes:
        campos.data === atual.data ? situacoes : transferir(situacoes, id, null, () => true),
    }
  }

  if (escopo === 'dia') {
    const avulsa = criar(novoId, { ...campos, data, diasSemana: [] })
    const original = { ...atual, excecoes: [...atual.excecoes, data] }
    return {
      tarefas: [...trocar(tarefas, original), avulsa],
      situacoes: transferir(situacoes, id, novoId, (dia) => dia === data),
    }
  }

  if (data <= atual.data) {
    return { tarefas: trocar(tarefas, { ...atual, ...campos, data: atual.data }), situacoes }
  }

  const continuacao: Tarefa = {
    ...criar(novoId, { ...campos, data }),
    ate: campos.diasSemana.length ? atual.ate : null,
    excecoes: atual.excecoes.filter((dia) => dia >= data),
  }
  return {
    tarefas: [...trocar(tarefas, { ...atual, ate: data }), continuacao],
    situacoes: transferir(situacoes, id, novoId, (dia) => dia >= data),
  }
}

export function excluir(
  { tarefas, situacoes }: Agenda,
  { id, data, escopo }: { id: string; data: string; escopo: Escopo },
): Agenda {
  const atual = tarefas.find((tarefa) => tarefa.id === id)
  if (!atual) return { tarefas, situacoes }

  if (atual.diasSemana.length === 0 || (escopo === 'diante' && data <= atual.data)) {
    return {
      tarefas: tarefas.filter((tarefa) => tarefa.id !== id),
      situacoes: transferir(situacoes, id, null, () => true),
    }
  }
  return escopo === 'dia'
    ? {
        tarefas: trocar(tarefas, { ...atual, excecoes: [...atual.excecoes, data] }),
        situacoes: transferir(situacoes, id, null, (dia) => dia === data),
      }
    : {
        tarefas: trocar(tarefas, { ...atual, ate: data }),
        situacoes: transferir(situacoes, id, null, (dia) => dia >= data),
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
