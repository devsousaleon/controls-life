import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { turnoAtual } from '../dominio/jornada'
import { usePonto } from './usePonto'

/** Dados do ponto e o turno de agora. */
export function useTurno() {
  const agora = useAgora()
  const dados = usePonto()
  return { agora, dados, turno: turnoAtual(dados, agora) }
}
