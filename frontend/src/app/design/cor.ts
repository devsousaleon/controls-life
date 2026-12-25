import { useSyncExternalStore } from 'react'

/** Cores de destaque que a pessoa pode escolher, para os temas claro e escuro. */
export const CORES_DO_SISTEMA = [
  { id: 'verde', nome: 'Verde', claro: '#17714b', escuro: '#57c795' },
  { id: 'azul', nome: 'Azul', claro: '#2f57c4', escuro: '#8fb0ff' },
  { id: 'roxo', nome: 'Roxo', claro: '#7440b8', escuro: '#c3a0f7' },
  { id: 'vermelho', nome: 'Vermelho', claro: '#b81f33', escuro: '#ff8a90' },
  { id: 'laranja', nome: 'Laranja', claro: '#a84b00', escuro: '#ffa552' },
] as const

export type CorId = (typeof CORES_DO_SISTEMA)[number]['id']

const CHAVE = 'controls-life-cor'
const ouvintes = new Set<() => void>()

/** É uma preferência da interface, como o tema claro ou escuro, então não vai para o backup. */
function lerPreferencia(): CorId {
  try {
    const salva = localStorage.getItem(CHAVE)
    return CORES_DO_SISTEMA.find((c) => c.id === salva)?.id ?? 'verde'
  } catch {
    return 'verde'
  }
}

let atual = lerPreferencia()

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

export function escolherCor(cor: CorId) {
  atual = cor
  try {
    localStorage.setItem(CHAVE, cor)
  } catch {
    // Sem armazenamento, a escolha vale só até fechar.
  }
  ouvintes.forEach((ouvinte) => ouvinte())
}

export const useCor = () => useSyncExternalStore(assinar, () => atual)
