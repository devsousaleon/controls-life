import type { Repositorio } from '../funcionalidades/criarStore'
import { avisarModuloDanificado, gravarModulo, lerModulo, observarDados } from './pastaLocal'

/**
 * Guarda os dados do módulo no arquivo da pasta escolhida, na parte `id`.
 * `validar` devolve null se estiverem danificados.
 */
export function criarRepositorioPasta<T>(
  id: string,
  iniciais: T,
  validar: (valor: unknown) => T | null,
): Repositorio<T> {
  return {
    carregar() {
      const valor = lerModulo(id)
      if (valor === undefined) return iniciais
      const dados = validar(valor)
      if (dados) return dados
      // Guarda uma cópia do arquivo antes que os dados vazios o substituam.
      avisarModuloDanificado()
      return iniciais
    },
    salvar: (dados) => gravarModulo(id, dados),
    observar: observarDados,
  }
}
