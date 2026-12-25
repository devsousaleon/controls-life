import { fecharRetorno, mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { rotinaStore } from '../composicao'
import type { Ocorrencia } from '../dominio/agenda'
import { tarefasQueFaltam, type ModeloRotina } from '../dominio/modelos'
import type { CamposTarefa, Situacao } from '../dominio/tipos'
import type { AlvoTarefa } from './criarRotinaStore'

/** Executa uma mudança e oferece desfazer. Devolve false se não foi possível salvar. */
function comDesfazer(mensagem: string, mudar: () => void): boolean {
  const anterior = rotinaStore.obter()
  if (!tentarSalvar(mudar)) return false
  mostrarRetorno(mensagem, () => rotinaStore.restaurar(anterior))
  return true
}

export const criarTarefa = (campos: CamposTarefa) =>
  comDesfazer('Tarefa criada.', () => rotinaStore.adicionar([campos]))

export const editarTarefa = (alvo: AlvoTarefa, campos: CamposTarefa) =>
  comDesfazer('Tarefa salva.', () => rotinaStore.editar(alvo, campos))

export const excluirTarefa = (alvo: AlvoTarefa) =>
  comDesfazer('Tarefa excluída.', () => rotinaStore.excluir(alvo))

export function alternarConclusao({ tarefa, data, situacao }: Ocorrencia) {
  // Um "Desfazer" ainda aberto apagaria também esta marcação.
  fecharRetorno()
  tentarSalvar(() =>
    rotinaStore.marcar(tarefa.id, data, situacao === 'concluida' ? null : 'concluida'),
  )
}

const RESPOSTAS: Record<Situacao, string> = {
  iniciada: 'Tarefa iniciada.',
  concluida: 'Tarefa concluída.',
  pulada: 'Tarefa pulada hoje.',
}

export const responderLembrete = (id: string, data: string, situacao: Situacao) =>
  comDesfazer(RESPOSTAS[situacao], () => rotinaStore.marcar(id, data, situacao))

export function aplicarModelo(modelo: ModeloRotina, hoje: string) {
  const novas = tarefasQueFaltam(modelo, rotinaStore.obter().tarefas, hoje)
  if (novas.length === 0) {
    mostrarRetorno(`A rotina "${modelo.nome}" já está aplicada.`)
    return
  }
  comDesfazer(
    `${novas.length} ${novas.length === 1 ? 'tarefa adicionada' : 'tarefas adicionadas'} à rotina.`,
    () => rotinaStore.adicionar(novas),
  )
}
