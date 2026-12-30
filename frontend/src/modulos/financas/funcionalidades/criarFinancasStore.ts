import { criarStore, type Repositorio } from '../../../compartilhado/funcionalidades/criarStore'
import { novoId } from '../../../compartilhado/funcionalidades/novoId'
import * as categorias from '../dominio/categorias'
import * as livro from '../dominio/livro'
import {
  CATEGORIA_RESERVA,
  type CamposLancamento,
  type DatasDoCartao,
  type Livro,
  type Saldos,
  type TipoLancamento,
} from '../dominio/tipos'

/** Casos de uso de Finanças. Recebe o repositório, então não depende de onde os dados ficam. */
export function criarFinancasStore(repositorio: Repositorio<Livro>) {
  const { obter, assinar, atualizar } = criarStore(repositorio)
  /** Avisos antigos não voltam a aparecer, então só os últimos importam. */
  const AVISOS_GUARDADOS = 12

  return {
    obter,
    assinar,
    adicionar: (campos: CamposLancamento, mensal: boolean, hoje: string, parcelas = 1) =>
      atualizar(livro.adicionar(obter(), campos, { id: novoId(), mensal, hoje, parcelas })),
    editar: (alvo: string, campos: CamposLancamento, mensal: boolean, hoje: string) =>
      atualizar(livro.editar(obter(), alvo, campos, { id: novoId(), mensal, hoje })),
    excluir: (id: string) => atualizar(livro.excluir(obter(), id)),
    encerrarFixo: (id: string) => atualizar(livro.encerrarFixo(obter(), id)),
    criarCategoria: (tipo: TipoLancamento, nome: string) =>
      atualizar(categorias.criarCategoria(obter(), tipo, nome)),
    /** Muda o nome e, nos gastos, o limite por mês. */
    editarCategoria(tipo: TipoLancamento, de: string, para: string, limite: number | null) {
      const renomeado = categorias.renomearCategoria(obter(), tipo, de, para)
      const nome = de === CATEGORIA_RESERVA ? de : para.trim()
      atualizar(tipo === 'gasto' ? categorias.definirLimite(renomeado, nome, limite) : renomeado)
    },
    removerCategoria: (tipo: TipoLancamento, nome: string) =>
      atualizar(categorias.removerCategoria(obter(), tipo, nome)),
    ajustarSaldos: (saldos: Saldos) => atualizar(livro.ajustarSaldos(obter(), saldos)),
    /** `ajuste` soma no caixa o que faltar para bater com o banco. */
    importar: (itens: { id: string; campos: CamposLancamento }[], ajuste = 0) =>
      atualizar(livro.somarNoCaixa(livro.importar(obter(), itens), ajuste)),
    mudarCartao: (cartao: DatasDoCartao | null) => atualizar({ ...obter(), cartao }),
    marcarAviso: (id: string) =>
      atualizar({ ...obter(), avisos: [...obter().avisos, id].slice(-AVISOS_GUARDADOS) }),
    /** Lança o que venceu desde a última vez. Não grava nada se não houver novidade. */
    lancarFixos(hoje: string) {
      const novo = livro.lancarFixos(obter(), hoje)
      if (novo !== obter()) atualizar(novo)
    },
    /** Troca todos os dados, ao desfazer uma ação ou restaurar um backup. */
    restaurar: (anterior: Livro) => atualizar(anterior),
  }
}
