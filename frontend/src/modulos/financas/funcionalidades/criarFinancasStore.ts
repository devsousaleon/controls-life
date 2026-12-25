import { criarStore, type Repositorio } from '../../../compartilhado/funcionalidades/criarStore'
import { novoId } from '../../../compartilhado/funcionalidades/novoId'
import * as categorias from '../dominio/categorias'
import * as livro from '../dominio/livro'
import type {
  CamposFixo,
  CamposLancamento,
  LimiteCategoria,
  Livro,
  Saldos,
  TipoLancamento,
} from '../dominio/tipos'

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
    editarFixo: (id: string, campos: CamposFixo, hoje: string) =>
      atualizar(livro.editarFixo(obter(), id, campos, hoje)),
    criarCategoria: (tipo: TipoLancamento, nome: string) =>
      atualizar(categorias.criarCategoria(obter(), tipo, nome)),
    removerCategoria: (tipo: TipoLancamento, nome: string) =>
      atualizar(categorias.removerCategoria(obter(), tipo, nome)),
    definirLimites: (limites: LimiteCategoria[]) =>
      atualizar(categorias.definirLimites(obter(), limites)),
    recategorizar: (ids: ReadonlySet<string>, tipo: TipoLancamento, categoria: string) =>
      atualizar(categorias.recategorizar(obter(), ids, tipo, categoria)),
    ajustarSaldos: (saldos: Saldos) => atualizar(livro.ajustarSaldos(obter(), saldos)),
    importar: (itens: { id: string; campos: CamposLancamento }[]) =>
      atualizar(livro.importar(obter(), itens)),
    /** Lança o que venceu desde a última vez. Não grava nada se não houver novidade. */
    lancarFixos(hoje: string) {
      const novo = livro.lancarFixos(obter(), hoje)
      if (novo !== obter()) atualizar(novo)
    },
    /** Troca todos os dados, ao desfazer uma ação ou restaurar um backup. */
    restaurar: (anterior: Livro) => atualizar(anterior),
  }
}
