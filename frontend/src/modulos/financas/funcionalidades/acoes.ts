import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { financasStore } from '../composicao'
import { novoId } from '../../../compartilhado/funcionalidades/novoId'
import type { ErroCategoria } from '../dominio/organizacao'
import type { Categoria, CamposLancamento, GrupoCategoria, Meta, Saldos } from '../dominio/tipos'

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

export const ajustarSaldos = (saldos: Saldos, hoje: string) =>
  comDesfazer('Saldos atualizados.', () => financasStore.ajustarSaldos(saldos, hoje))

export const MENSAGENS_CATEGORIA: Record<ErroCategoria, string> = {
  'nome-vazio': 'Informe um nome.',
  'ja-existe': 'Já existe uma categoria com esse nome.',
  protegida: '"Outros" não pode ser renomeada nem excluída.',
}

/** Executa uma mudança de categoria; devolve a mensagem de erro ou null se deu certo. */
function mudarCategoria(mensagem: string, mudar: () => ErroCategoria | null): string | null {
  const anterior = financasStore.obter()
  const erro = mudar()
  if (erro) return MENSAGENS_CATEGORIA[erro]
  mostrarRetorno(mensagem, () => financasStore.restaurar(anterior))
  return null
}

export const criarCategoria = (grupo: GrupoCategoria, nova: Categoria) =>
  mudarCategoria('Categoria criada.', () => financasStore.criarCategoria(grupo, nova))

export const editarCategoria = (grupo: GrupoCategoria, atual: string, nova: Categoria) =>
  mudarCategoria('Categoria salva.', () => financasStore.editarCategoria(grupo, atual, nova))

export const excluirCategoria = (grupo: GrupoCategoria, nome: string) =>
  mudarCategoria(`Categoria excluída. Os lançamentos foram para "Outros".`, () =>
    financasStore.excluirCategoria(grupo, nome),
  )

export const definirLimites = (limites: Record<string, number>) =>
  comDesfazer('Limites salvos.', () => financasStore.definirLimites(limites))

export const esquecerRegra = (chave: string) =>
  comDesfazer('Regra apagada.', () => financasStore.esquecerRegra(chave))

export const salvarMeta = (meta: Omit<Meta, 'id'> & { id?: string }) =>
  comDesfazer(meta.id ? 'Meta salva.' : 'Meta criada.', () =>
    financasStore.salvarMeta({ ...meta, id: meta.id ?? novoId() }),
  )

export const excluirMeta = (id: string) => comDesfazer('Meta excluída.', () => financasStore.excluirMeta(id))
