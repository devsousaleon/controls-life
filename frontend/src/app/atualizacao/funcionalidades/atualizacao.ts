import { useSyncExternalStore } from 'react'
import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { programa, type EstadoAtualizacao, type Programa } from '../../../compartilhado/infraestrutura/programa'

let atual: EstadoAtualizacao | null = null
let ligado = false
const ouvintes = new Set<() => void>()

function definir(estado: EstadoAtualizacao) {
  if (estado.fase === 'atualizado' && atual?.fase !== 'atualizado') mostrarRetorno(estado.mensagem)
  atual = estado
  ouvintes.forEach((ouvinte) => ouvinte())
}

/** Começa a acompanhar e confirma ao programa que a interface abriu. */
export function ligarAtualizacao() {
  const atualizacao = programa()?.atualizacao
  if (!atualizacao || ligado) return
  ligado = true
  atualizacao.aoMudar(definir)
  atualizacao.pronto().then(definir, () => {})
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

/** Null no navegador e até o programa responder. */
export const useAtualizacao = () => useSyncExternalStore(assinar, () => atual)

export async function pedirAtualizacao(acao: (api: Programa['atualizacao']) => Promise<EstadoAtualizacao>) {
  const atualizacao = programa()?.atualizacao
  if (!atualizacao) return
  try {
    definir(await acao(atualizacao))
  } catch {
    mostrarRetorno('Não foi possível concluir. Tente de novo.')
  }
}
