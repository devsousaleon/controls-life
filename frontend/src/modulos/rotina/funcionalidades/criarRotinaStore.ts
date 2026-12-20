import { criarStore, type Repositorio } from '../../../compartilhado/funcionalidades/criarStore'
import { novoId } from '../../../compartilhado/funcionalidades/novoId'
import { adicionar, editar, excluir, marcar } from '../dominio/edicao'
import type {
  Agenda,
  CamposTarefa,
  DadosRotina,
  Escopo,
  PreferenciasLembrete,
  Situacao,
} from '../dominio/tipos'

export interface AlvoTarefa {
  id: string
  data: string
  escopo: Escopo
}

/** Casos de uso da Rotina. Recebe o repositório, então não depende de onde os dados ficam. */
export function criarRotinaStore(repositorio: Repositorio<DadosRotina>) {
  const { obter, assinar, atualizar } = criarStore(repositorio)

  return {
    obter,
    assinar,
    /** Troca todos os dados, ao restaurar um backup. */
    substituir: (dados: DadosRotina) => atualizar(dados),
    adicionar(novas: CamposTarefa[]) {
      const inicial: Agenda = obter()
      const { tarefas } = novas.reduce((agenda, campos) => adicionar(agenda, novoId(), campos), inicial)
      atualizar({ tarefas })
    },
    editar: (alvo: AlvoTarefa, campos: CamposTarefa) =>
      atualizar(editar(obter(), alvo, campos, novoId())),
    excluir: (alvo: AlvoTarefa) => atualizar(excluir(obter(), alvo)),
    marcar(id: string, data: string, situacao: Situacao | null) {
      atualizar({ situacoes: marcar(obter(), id, data, situacao).situacoes })
    },
    /** Volta tarefas e situações a um estado anterior, para desfazer uma ação. */
    restaurar: ({ tarefas, situacoes }: Agenda) => atualizar({ tarefas, situacoes }),
    alterarPreferencias(mudanca: Partial<PreferenciasLembrete>) {
      atualizar({ preferencias: { ...obter().preferencias, ...mudanca } })
    },
    adiarLembrete(chave: string, ate: number, hoje: string) {
      const deHoje = Object.entries(obter().adiamentos).filter(([c]) => c.startsWith(hoje))
      atualizar({ adiamentos: { ...Object.fromEntries(deHoje), [chave]: ate } })
    },
    marcarEnviados(ids: string[], hoje: string) {
      const deHoje = obter().lembretesEnviados.filter((id) => id.startsWith(hoje))
      atualizar({ lembretesEnviados: [...deHoje, ...ids] })
    },
  }
}
