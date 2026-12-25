import { mascarar } from '../../../compartilhado/funcionalidades/mascarar'
import { useNivelOculto } from '../../../compartilhado/funcionalidades/valoresOcultos'
import { formatarReais } from '../dominio/dinheiro'

/** Formata dinheiro para a tela, respeitando a opção de ocultar valores e a animação dela. */
export function useReais(): (centavos: number) => string {
  const nivel = useNivelOculto()
  return nivel === 0 ? formatarReais : (centavos) => mascarar(formatarReais(centavos), nivel)
}
