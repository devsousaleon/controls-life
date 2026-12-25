import { useValoresOcultos } from '../../../compartilhado/funcionalidades/valoresOcultos'
import { formatarReais } from '../dominio/dinheiro'

export const VALOR_OCULTO = 'R$ ••••'

const ocultar = () => VALOR_OCULTO

/** Formata dinheiro para a tela, respeitando a opção de ocultar valores. */
export const useReais = (): ((centavos: number) => string) => (useValoresOcultos() ? ocultar : formatarReais)
