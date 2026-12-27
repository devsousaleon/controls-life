import { criarStore, type Repositorio } from '../../../compartilhado/funcionalidades/criarStore'
import { novoId } from '../../../compartilhado/funcionalidades/novoId'
import { adicionar, alternarSubtarefa, editar, excluir, marcar, mover } from '../dominio/edicao'
import {
  alternarRotina,
  aplicarModelo,
  criarRotina,
  removerRotina,
  renomearRotina,
  type ModeloRotina,
} from '../dominio/rotinas'
import type {
  CamposTarefa,
  Categoria,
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
    adicionar: (campos: CamposTarefa) => atualizar(adicionar(obter(), novoId(), campos)),
    editar: (alvo: AlvoTarefa, campos: CamposTarefa) =>
      atualizar(editar(obter(), alvo, campos, novoId())),
    excluir: (alvo: AlvoTarefa) => atualizar(excluir(obter(), alvo)),
    mover: (id: string, de: string, para: string) =>
      atualizar(mover(obter(), { id, de, para }, novoId())),
    marcar: (id: string, data: string, situacao: Situacao | null) =>
      atualizar(marcar(obter(), id, data, situacao)),
    alternarSubtarefa: (id: string, data: string, subtarefa: string) =>
      atualizar(alternarSubtarefa(obter(), id, data, subtarefa)),
    /** Devolve o id da rotina criada. */
    criarRotina(nome: string): string {
      const id = novoId()
      atualizar(criarRotina(obter(), id, nome))
      return id
    },
    renomearRotina: (id: string, nome: string) => atualizar(renomearRotina(obter(), id, nome)),
    alternarRotina: (id: string, hoje: string) => atualizar(alternarRotina(obter(), id, hoje)),
    removerRotina: (id: string, hoje: string, comTarefas: boolean) =>
      atualizar(removerRotina(obter(), id, hoje, comTarefas)),
    aplicarModelo: (modelo: ModeloRotina, hoje: string) =>
      atualizar(aplicarModelo(obter(), modelo, hoje, novoId)),
    /** Cria a categoria ou troca a que tem o mesmo id. */
    salvarCategoria(categoria: Omit<Categoria, 'id'> & { id?: string }) {
      const { categorias } = obter()
      const { id = novoId() } = categoria
      const nova: Categoria = { ...categoria, id }
      atualizar({
        categorias: categorias.some((c) => c.id === id)
          ? categorias.map((c) => (c.id === id ? nova : c))
          : [...categorias, nova],
      })
    },
    /** As tarefas da categoria ficam sem categoria. */
    removerCategoria(id: string) {
      const { categorias, tarefas } = obter()
      atualizar({
        categorias: categorias.filter((c) => c.id !== id),
        tarefas: tarefas.map((t) => (t.categoriaId === id ? { ...t, categoriaId: null } : t)),
      })
    },
    /** Volta o que a pessoa registrou a um estado anterior, para desfazer uma ação. */
    restaurar: ({ tarefas, situacoes, subtarefasFeitas, rotinas, categorias }: DadosRotina) =>
      atualizar({ tarefas, situacoes, subtarefasFeitas, rotinas, categorias }),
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
