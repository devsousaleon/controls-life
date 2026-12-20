import { criarStore, type Repositorio } from '../../../compartilhado/funcionalidades/criarStore'
import { novoId } from '../../../compartilhado/funcionalidades/novoId'
import * as livro from '../dominio/livro'
import * as organizacao from '../dominio/organizacao'
import type { Categoria, CamposLancamento, GrupoCategoria, Livro, Meta, RegraCategoria, Saldos } from '../dominio/tipos'

/** Casos de uso de Finanças. Recebe o repositório, então não depende de onde os dados ficam. */
export function criarFinancasStore(repositorio: Repositorio<Livro>) {
  const { obter, assinar, atualizar } = criarStore(repositorio)

  return {
    obter,
    assinar,
    adicionar: (campos: CamposLancamento, mensal: boolean, hoje: string) =>
      atualizar(livro.adicionar(obter(), campos, { id: novoId(), mensal, hoje })),
    editar: (alvo: string, campos: CamposLancamento, mensal: boolean, hoje: string) =>
      atualizar(livro.editar(obter(), alvo, campos, { id: novoId(), mensal, hoje })),
    excluir: (id: string) => atualizar(livro.excluir(obter(), id)),
    encerrarFixo: (id: string) => atualizar(livro.encerrarFixo(obter(), id)),
    ajustarSaldos: (saldos: Saldos, hoje: string) => atualizar(livro.ajustarSaldos(obter(), saldos, hoje)),
    /** Grava os itens e as regras aprendidas com as correções, numa só mudança. */
    importar: (itens: { id: string; campos: CamposLancamento }[], regras: RegraCategoria[] = []) =>
      atualizar(organizacao.aprenderRegras(livro.importar(obter(), itens), regras)),
    /** Devolve o erro, se houver; senão grava. */
    criarCategoria(grupo: GrupoCategoria, nova: Categoria) {
      const r = organizacao.criarCategoria(obter(), grupo, nova)
      if (typeof r === 'string') return r
      atualizar(r)
      return null
    },
    editarCategoria(grupo: GrupoCategoria, atual: string, nova: Categoria) {
      const r = organizacao.editarCategoria(obter(), grupo, atual, nova)
      if (typeof r === 'string') return r
      atualizar(r)
      return null
    },
    excluirCategoria(grupo: GrupoCategoria, nome: string) {
      const r = organizacao.excluirCategoria(obter(), grupo, nome)
      if (typeof r === 'string') return r
      atualizar(r)
      return null
    },
    definirLimites: (limites: Record<string, number>) => atualizar(organizacao.definirLimites(obter(), limites)),
    esquecerRegra: (chave: string) => atualizar(organizacao.esquecerRegra(obter(), chave)),
    salvarMeta: (meta: Meta) => atualizar(organizacao.salvarMeta(obter(), meta)),
    excluirMeta: (id: string) => atualizar(organizacao.excluirMeta(obter(), id)),
    /** Lança o que venceu desde a última vez. Não grava nada se não houver novidade. */
    lancarFixos(hoje: string) {
      const novo = livro.lancarFixos(obter(), hoje)
      if (novo !== obter()) atualizar(novo)
    },
    /** Troca todos os dados, ao desfazer uma ação ou restaurar um backup. */
    restaurar: (anterior: Livro) => atualizar(anterior),
  }
}
