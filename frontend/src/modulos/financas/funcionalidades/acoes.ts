import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { financasStore } from '../composicao'
import type { CamposLancamento, Saldos, TipoLancamento } from '../dominio/tipos'

/** Executa uma mudança e oferece desfazer. Devolve false se não foi possível salvar. */
function comDesfazer(mensagem: string, mudar: () => void): boolean {
  const anterior = financasStore.obter()
  if (!tentarSalvar(mudar)) return false
  mostrarRetorno(mensagem, () => financasStore.restaurar(anterior))
  return true
}

export function criarLancamento(campos: CamposLancamento, mensal: boolean, hoje: string): boolean {
  const quantos = () => financasStore.obter().lancamentos.length
  const antes = quantos()
  const anterior = financasStore.obter()
  if (!tentarSalvar(() => financasStore.adicionar(campos, mensal, hoje))) return false
  const criados = quantos() - antes
  mostrarRetorno(
    criados > 1 ? `${criados} lançamentos criados, um por mês até hoje.` : 'Lançamento criado.',
    () => financasStore.restaurar(anterior),
  )
  return true
}

export const editarLancamento = (
  id: string,
  campos: CamposLancamento,
  mensal: boolean,
  hoje: string,
) => comDesfazer('Lançamento salvo.', () => financasStore.editar(id, campos, mensal, hoje))

export const excluirLancamento = (id: string) =>
  comDesfazer('Lançamento excluído.', () => financasStore.excluir(id))

export const encerrarFixo = (id: string) =>
  comDesfazer('Repetição encerrada.', () => financasStore.encerrarFixo(id))

export const criarCategoria = (tipo: TipoLancamento, nome: string) =>
  comDesfazer('Categoria criada.', () => financasStore.criarCategoria(tipo, nome))

export const renomearCategoria = (tipo: TipoLancamento, de: string, para: string) =>
  comDesfazer('Categoria renomeada.', () => financasStore.renomearCategoria(tipo, de, para))

export const removerCategoria = (tipo: TipoLancamento, nome: string) =>
  comDesfazer('Categoria removida. O que estava nela foi para Outros.', () =>
    financasStore.removerCategoria(tipo, nome),
  )

export const ajustarSaldos = (saldos: Saldos) =>
  comDesfazer('Saldos atualizados.', () => financasStore.ajustarSaldos(saldos))
