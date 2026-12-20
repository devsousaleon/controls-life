import { diaValido } from '../../../../compartilhado/funcionalidades/tempo'
import { VALOR_MAXIMO } from '../dinheiro'

/**
 * Lê valores com sinal em qualquer formato que os bancos usam: "-40.00", "1234.5",
 * "-1.234,56", "R$ 40,00", "−R$ 1.000,00". Devolve centavos ou null.
 */
export function lerNumero(texto: string): number | null {
  let limpo = texto.replace(/R\$|\s|\u00a0/g, '')
  const negativo = /^[-−–]/.test(limpo) || /^\(.*\)$/.test(limpo)
  limpo = limpo.replace(/^[-−–+(]|\)$/g, '')
  if (!/^[\d.,]+$/.test(limpo)) return null

  const virgula = limpo.lastIndexOf(',')
  const ponto = limpo.lastIndexOf('.')
  // O último separador é o decimal, exceto em "1.200", que é milhar.
  const soMilhar = /^\d{1,3}(\.\d{3})+$/.test(limpo)
  const decimal = virgula > ponto ? virgula : ponto > virgula && !soMilhar ? ponto : -1
  const comMilhar = decimal < 0 ? limpo : limpo.slice(0, decimal)
  // Separadores de milhar só valem em grupos de três: "12.345.6" não é número.
  if (/[.,]/.test(comMilhar) && !/^\d{1,3}([.,]\d{3})+$/.test(comMilhar)) return null
  // O mesmo sinal não pode ser milhar e decimal ao mesmo tempo.
  if (decimal >= 0 && comMilhar.includes(limpo[decimal]!)) return null
  const inteiro = comMilhar.replace(/[.,]/g, '')
  const fracao = decimal < 0 ? '' : limpo.slice(decimal + 1)
  if (!/^\d*$/.test(inteiro) || !/^\d{0,2}$/.test(fracao)) return null

  const centavos = Number(inteiro || '0') * 100 + Number(fracao.padEnd(2, '0'))
  if (centavos > VALOR_MAXIMO) return null
  return negativo ? -centavos : centavos
}

/** Lê "31/12/2026", "2026-12-31" ou "20261231…" (OFX). Devolve "AAAA-MM-DD" ou null. */
export function lerData(texto: string): string | null {
  const t = texto.trim()
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t)
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t)
  const ofx = /^(\d{4})(\d{2})(\d{2})/.exec(t)
  const chave = br
    ? `${br[3]}-${br[2]!.padStart(2, '0')}-${br[1]!.padStart(2, '0')}`
    : iso
      ? `${iso[1]}-${iso[2]}-${iso[3]}`
      : ofx
        ? `${ofx[1]}-${ofx[2]}-${ofx[3]}`
        : null
  return chave && diaValido(chave) ? chave : null
}
