import { fecharRetorno, mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { dataDaChave, formatarHorario } from '../../../compartilhado/funcionalidades/tempo'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { rotinaStore } from '../composicao'
import type { Ocorrencia } from '../dominio/agenda'
import { deslocar, type Bloco } from '../dominio/linhaDoTempo'
import { ligada, type ModeloRotina } from '../dominio/rotinas'
import type { CamposTarefa, Categoria, Rotina, Situacao } from '../dominio/tipos'
import type { AlvoTarefa } from './criarRotinaStore'

/** Executa uma mudança e oferece desfazer. Devolve false se não foi possível salvar. */
function comDesfazer(mensagem: string, mudar: () => void): boolean {
  const anterior = rotinaStore.obter()
  if (!tentarSalvar(mudar)) return false
  mostrarRetorno(mensagem, () => rotinaStore.restaurar(anterior))
  return true
}

/** Mudança pequena, que se desfaz com outro clique. */
function semAviso(mudar: () => void) {
  // Um "Desfazer" ainda aberto apagaria também esta mudança.
  fecharRetorno()
  return tentarSalvar(mudar)
}

export const criarTarefa = (campos: CamposTarefa) =>
  comDesfazer('Tarefa criada.', () => rotinaStore.adicionar(campos))

export const editarTarefa = (alvo: AlvoTarefa, campos: CamposTarefa) =>
  comDesfazer('Tarefa salva.', () => rotinaStore.editar(alvo, campos))

export const excluirTarefa = (alvo: AlvoTarefa) =>
  comDesfazer('Tarefa excluída.', () => rotinaStore.excluir(alvo))

export const alternarConclusao = ({ tarefa, data, situacao }: Ocorrencia) =>
  semAviso(() =>
    rotinaStore.marcar(tarefa.id, data, situacao === 'concluida' ? null : 'concluida'),
  )

export const alternarSubtarefa = ({ tarefa, data }: Ocorrencia, subtarefa: string) =>
  semAviso(() => rotinaStore.alternarSubtarefa(tarefa.id, data, subtarefa))

const RESPOSTAS: Record<Situacao, string> = {
  iniciada: 'Tarefa iniciada.',
  concluida: 'Tarefa concluída.',
  pulada: 'Tarefa pulada.',
}

export const responderTarefa = (id: string, data: string, situacao: Situacao | null) =>
  comDesfazer(situacao ? RESPOSTAS[situacao] : 'A tarefa voltou para "a fazer".', () =>
    rotinaStore.marcar(id, data, situacao),
  )

export function moverTarefa({ tarefa, data }: Ocorrencia, para: string) {
  const dia = dataDaChave(para).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
  return comDesfazer(`Tarefa movida para ${dia}.`, () => rotinaStore.mover(tarefa.id, data, para))
}

/** Muda o horário depois de arrastar. Em tarefa que se repete, vale só para esse dia. */
export function reagendar(bloco: Bloco, minutos: number) {
  const { tarefa, data } = bloco.ocorrencia
  const horario = deslocar(bloco, minutos)
  if (horario.inicio === tarefa.inicio) return
  comDesfazer(`${tarefa.nome}: ${formatarHorario(horario.inicio)}.`, () =>
    rotinaStore.editar({ id: tarefa.id, data, escopo: 'dia' }, { ...tarefa, ...horario }),
  )
}

/** Devolve o id da rotina criada, ou null se não foi possível salvar. */
export function criarRotina(nome: string): string | null {
  let id: string | null = null
  comDesfazer('Rotina criada.', () => {
    id = rotinaStore.criarRotina(nome.trim())
  })
  return id
}

export const renomearRotina = (id: string, nome: string) =>
  comDesfazer('Rotina renomeada.', () => rotinaStore.renomearRotina(id, nome.trim()))

export const alternarRotina = (rotina: Rotina, hoje: string) =>
  comDesfazer(ligada(rotina) ? `${rotina.nome}: desligada.` : `${rotina.nome}: ligada.`, () =>
    rotinaStore.alternarRotina(rotina.id, hoje),
  )

export const removerRotina = (id: string, hoje: string, comTarefas: boolean) =>
  comDesfazer('Rotina excluída.', () => rotinaStore.removerRotina(id, hoje, comTarefas))

export const aplicarModelo = (modelo: ModeloRotina, hoje: string) =>
  comDesfazer(`Rotina "${modelo.nome}" criada.`, () => rotinaStore.aplicarModelo(modelo, hoje))

export const salvarCategoria = (categoria: Omit<Categoria, 'id'> & { id?: string }) =>
  comDesfazer('Categoria salva.', () =>
    rotinaStore.salvarCategoria({ ...categoria, nome: categoria.nome.trim() }),
  )

export const removerCategoria = (id: string) =>
  comDesfazer('Categoria removida.', () => rotinaStore.removerCategoria(id))
