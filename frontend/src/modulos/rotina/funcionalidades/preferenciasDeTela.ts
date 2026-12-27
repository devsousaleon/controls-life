import { useSyncExternalStore } from 'react'

export const VISOES = [
  { id: 'dia', nome: 'Dia' },
  { id: 'semana', nome: 'Semana' },
  { id: 'mes', nome: 'Mês' },
  { id: 'constancia', nome: 'Constância' },
] as const
export type Visao = (typeof VISOES)[number]['id']

export const MODOS_DO_DIA = [
  { id: 'lista', nome: 'Lista' },
  { id: 'horarios', nome: 'Horários' },
] as const
export type ModoDoDia = (typeof MODOS_DO_DIA)[number]['id']

/** Lembra uma escolha da interface. Não vai para os saves nem para o backup. */
function criarPreferencia<T extends string>(chave: string, opcoes: readonly { id: T }[], inicial: T) {
  const ouvintes = new Set<() => void>()
  let atual = inicial
  try {
    atual = opcoes.find(({ id }) => id === localStorage.getItem(chave))?.id ?? inicial
  } catch {
    // Sem armazenamento, começa na opção inicial.
  }

  function assinar(ouvinte: () => void) {
    ouvintes.add(ouvinte)
    return () => {
      ouvintes.delete(ouvinte)
    }
  }
  function escolher(nova: T) {
    atual = nova
    try {
      localStorage.setItem(chave, nova)
    } catch {
      // A escolha vale só até fechar.
    }
    ouvintes.forEach((ouvinte) => ouvinte())
  }
  return () => [useSyncExternalStore(assinar, () => atual), escolher] as const
}

export const useVisao = criarPreferencia<Visao>('controls-life-rotina-visao', VISOES, 'dia')
export const useModoDoDia = criarPreferencia<ModoDoDia>(
  'controls-life-rotina-dia',
  MODOS_DO_DIA,
  'lista',
)
