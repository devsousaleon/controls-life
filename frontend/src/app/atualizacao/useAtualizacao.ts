import { useSyncExternalStore } from 'react'
import { desktop, type EstadoAtualizacao } from '../../compartilhado/infraestrutura/desktop'

let estado: EstadoAtualizacao | null = null
const ouvintes = new Set<() => void>()

function definir(novo: EstadoAtualizacao) {
  // O processo principal numera os estados: um mais antigo que chega atrasado é ignorado.
  if (estado && novo.revision < estado.revision) return
  estado = novo
  ouvintes.forEach((avisar) => avisar())
}

if (desktop) {
  desktop.github.subscribe(definir)
  void desktop.github.status().then(definir, () => {})
}

function assinar(aoMudar: () => void) {
  ouvintes.add(aoMudar)
  return () => {
    ouvintes.delete(aoMudar)
  }
}

/** Estado da atualização pelo GitHub; null no navegador ou antes da primeira resposta. */
export const useAtualizacao = () => useSyncExternalStore(assinar, () => estado)

/** Executa uma ação do atualizador. Devolve a mensagem de erro, ou null. */
export async function executar(
  acao: (api: NonNullable<typeof desktop>['github']) => Promise<EstadoAtualizacao>,
): Promise<string | null> {
  if (!desktop) return 'As atualizações pelo GitHub funcionam no aplicativo para Windows.'
  try {
    definir(await acao(desktop.github))
    return null
  } catch (erro) {
    return erro instanceof Error ? erro.message : 'Não foi possível concluir a atualização.'
  }
}

/** Fases em que vale chamar atenção no ícone do topo. */
export const temNovidade = (valor: EstadoAtualizacao | null) =>
  Boolean(valor && ['available', 'ready', 'blocked'].includes(valor.phase))
