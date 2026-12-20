import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { financasStore } from '../composicao'
import type { CamposLancamento, Saldos } from '../dominio/tipos'

/** Executa uma mudança e oferece desfazer. */
function comDesfazer(mensagem: string, mudar: () => void) {
  const anterior = financasStore.obter()
  mudar()
  mostrarRetorno(mensagem, () => financasStore.restaurar(anterior))
}

export function criarLancamento(campos: CamposLancamento, mensal: boolean, hoje: string) {
  const quantos = () => financasStore.obter().lancamentos.length
  const antes = quantos()
  const anterior = financasStore.obter()
  financasStore.adicionar(campos, mensal, hoje)
  const criados = quantos() - antes
  mostrarRetorno(
    criados > 1 ? `${criados} lançamentos criados, um por mês até hoje.` : 'Lançamento criado.',
    () => financasStore.restaurar(anterior),
  )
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

export const ajustarSaldos = (saldos: Saldos) =>
  comDesfazer('Saldos atualizados.', () => financasStore.ajustarSaldos(saldos))
