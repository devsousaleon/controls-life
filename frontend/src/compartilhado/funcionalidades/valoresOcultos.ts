import { useSyncExternalStore } from 'react'

const CHAVE = 'controls-life-valores-ocultos'
const ouvintes = new Set<() => void>()

/** É uma preferência da interface, como o tema, então não vai para os saves nem para o backup. */
function lerPreferencia(): boolean {
  try {
    return localStorage.getItem(CHAVE) === 'sim'
  } catch {
    return false
  }
}

let ocultos = lerPreferencia()

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

export function alternarValoresOcultos() {
  ocultos = !ocultos
  try {
    localStorage.setItem(CHAVE, ocultos ? 'sim' : 'nao')
  } catch {
    // Sem armazenamento, a escolha vale só até fechar.
  }
  ouvintes.forEach((ouvinte) => ouvinte())
}

/** Indica se os valores em dinheiro devem aparecer mascarados. */
export const useValoresOcultos = () => useSyncExternalStore(assinar, () => ocultos)
