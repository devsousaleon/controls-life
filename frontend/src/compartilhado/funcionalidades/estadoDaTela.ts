import { useCallback, useSyncExternalStore } from 'react'

const valores = new Map<string, unknown>()
const ouvintes = new Set<() => void>()

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

/**
 * Como `useState`, mas o valor sobrevive à troca de módulo. Dura até fechar o programa.
 * `inicial` precisa ser sempre a mesma referência (um texto, null ou uma constante).
 */
export function useEstadoDaTela<T>(chave: string, inicial: T): [T, (novo: T) => void] {
  const valor = useSyncExternalStore(assinar, () =>
    valores.has(chave) ? (valores.get(chave) as T) : inicial,
  )
  const definir = useCallback(
    (novo: T) => {
      valores.set(chave, novo)
      ouvintes.forEach((ouvinte) => ouvinte())
    },
    [chave],
  )
  return [valor, definir]
}
