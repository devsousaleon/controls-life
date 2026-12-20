import { useSyncExternalStore } from 'react'
import { rotinaStore } from '../composicao'

export const useRotina = () => useSyncExternalStore(rotinaStore.assinar, rotinaStore.obter)
