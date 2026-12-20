import { useSyncExternalStore } from 'react'

export type CorId = 'verde' | 'azul' | 'vermelho' | 'roxo' | 'branco'

export interface CorDestaque {
  id: CorId
  nome: string
  /** Destaque no tema claro: escuro o bastante para texto branco por cima. */
  claro: string
  /** Destaque no tema escuro: claro o bastante para texto escuro por cima. */
  escuro: string
}

/**
 * Cores de destaque do sistema, na ordem do seletor. A primeira é a padrão.
 * "Branco" vira grafite no tema claro, onde branco sumiria no fundo.
 */
export const cores: readonly [CorDestaque, ...CorDestaque[]] = [
  { id: 'verde', nome: 'Verde', claro: '#17714b', escuro: '#57c795' },
  { id: 'azul', nome: 'Azul', claro: '#3a55b4', escuro: '#93a9f5' },
  { id: 'vermelho', nome: 'Vermelho', claro: '#b3261e', escuro: '#f2867e' },
  { id: 'roxo', nome: 'Roxo', claro: '#6b3fb3', escuro: '#c3a3f5' },
  { id: 'branco', nome: 'Branco', claro: '#2b3330', escuro: '#eef2f0' },
]

const CHAVE = 'controls-life:cor'
const ouvintes = new Set<() => void>()

function lerCor(): CorId {
  const salva = localStorage.getItem(CHAVE)
  return cores.find((c) => c.id === salva)?.id ?? cores[0].id
}

function assinar(aoMudar: () => void) {
  ouvintes.add(aoMudar)
  // Mantém abas abertas ao mesmo tempo com a mesma cor.
  const aoMudarEmOutraAba = (e: StorageEvent) => e.key === CHAVE && aoMudar()
  window.addEventListener('storage', aoMudarEmOutraAba)
  return () => {
    ouvintes.delete(aoMudar)
    window.removeEventListener('storage', aoMudarEmOutraAba)
  }
}

export function definirCor(id: CorId) {
  localStorage.setItem(CHAVE, id)
  ouvintes.forEach((avisar) => avisar())
}

/** Cor de destaque escolhida, guardada no navegador. */
export function useCorDestaque(): CorId {
  return useSyncExternalStore(assinar, lerCor)
}
