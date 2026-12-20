import { useEffect, useSyncExternalStore } from 'react'
import { financasStore } from '../composicao'

export const useFinancas = () =>
  useSyncExternalStore(financasStore.assinar, financasStore.obter)

/** Lança as contas fixas vencidas ao abrir o módulo, quando o dia muda e ao restaurar um backup. */
export function useLancarFixos(hoje: string) {
  const { fixos } = useFinancas()
  useEffect(() => financasStore.lancarFixos(hoje), [hoje, fixos])
}
