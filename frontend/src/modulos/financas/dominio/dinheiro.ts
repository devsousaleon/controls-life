const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const VALOR_MAXIMO = 99_999_999_999

export const formatarReais = (centavos: number) => real.format(centavos / 100)

/** Sem o símbolo, para campos de texto e planilhas. */
export const formatarDecimal = (centavos: number) => decimal.format(centavos / 100)

/** Lê "1.234,56", "58,9", "58.90" ou "1.200". Devolve centavos, ou null se não for um valor. */
export function lerDinheiro(texto: string): number | null {
  const limpo = texto.replace(/R\$|\s/g, '')
  const brasileiro = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(limpo)
  const partes = brasileiro ?? /^(\d+)\.(\d{1,2})$/.exec(limpo)
  if (!partes) return null
  const reais = Number(partes[1]!.replaceAll('.', ''))
  const centavos = Number((partes[2] ?? '').padEnd(2, '0'))
  const total = reais * 100 + centavos
  return total <= VALOR_MAXIMO ? total : null
}
