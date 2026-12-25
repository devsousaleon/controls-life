import { useSyncExternalStore } from 'react'

export interface Retorno {
  id: number
  mensagem: string
  desfazer?: () => void
  /** Uma mudança foi feita. Falso para erros e informações. */
  concluido: boolean
}

let ultimoId = 0
let atual: Retorno | null = null
const ouvintes = new Set<() => void>()

function definir(novo: Retorno | null) {
  atual = novo
  ouvintes.forEach((ouvinte) => ouvinte())
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

/** Mensagem curta mostrada depois de uma ação, com a opção de desfazer. O que dá para desfazer foi concluído. */
export const mostrarRetorno = (mensagem: string, desfazer?: () => void, concluido = Boolean(desfazer)) =>
  definir({ id: ++ultimoId, mensagem, desfazer, concluido })

export const fecharRetorno = () => definir(null)

export const useRetorno = () => useSyncExternalStore(assinar, () => atual)
