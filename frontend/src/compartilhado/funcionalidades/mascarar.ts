export const VALOR_OCULTO = 'R$ ••••'

const PONTOS_NO_FIM = 4
/** Parte da animação em que os números viram pontos. No resto, os pontos se juntam. */
const TROCA = 0.7

/** Esconde um valor aos poucos. `nivel` vai de 0 (visível) a 1 (oculto). */
export function mascarar(texto: string, nivel: number): string {
  if (nivel <= 0) return texto
  if (nivel >= 1) return VALOR_OCULTO
  const [, prefixo = '', numero = ''] = /^(\D*)(.*)$/s.exec(texto) ?? []
  if (nivel < TROCA) {
    const trocados = Math.ceil((nivel / TROCA) * numero.length)
    return prefixo + '•'.repeat(trocados) + numero.slice(trocados)
  }
  const juntos = (nivel - TROCA) / (1 - TROCA)
  return prefixo + '•'.repeat(Math.round(numero.length + (PONTOS_NO_FIM - numero.length) * juntos))
}
