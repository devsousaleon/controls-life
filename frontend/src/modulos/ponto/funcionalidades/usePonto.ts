import { useSyncExternalStore } from 'react'
import { pontoStore } from '../composicao'

export const usePonto = () => useSyncExternalStore(pontoStore.assinar, pontoStore.obter)
