import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { pendentes, tarefasDoDia } from '../dominio/agenda'
import { useRotina } from './useRotina'

/** Quantas tarefas de hoje ainda não foram concluídas nem puladas. */
export function usePendentes(): number {
  const { dia } = useAgora()
  return pendentes(tarefasDoDia(useRotina(), dia)).length
}
