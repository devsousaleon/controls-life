import { lerDinheiro } from '../dominio/dinheiro'
import type { Saldos } from '../dominio/tipos'

export type ErrosSaldos = Partial<Record<keyof Saldos, string>>

export type ResultadoSaldos = { ok: true; saldos: Saldos } | { ok: false; erros: ErrosSaldos }

const MENSAGEM = 'Informe um valor, como 1.250,00.'

/** Como `lerDinheiro`, mas aceita saldo negativo: "-210,00" ou "-R$ 210,00". */
function lerSaldo(texto: string): number | null {
  const limpo = texto.replace(/R\$|\s/g, '')
  const negativo = /^[-−]/.test(limpo)
  const valor = lerDinheiro(negativo ? limpo.slice(1) : limpo)
  return negativo && valor ? -valor : valor
}

export function validarSaldos(form: Record<keyof Saldos, string>): ResultadoSaldos {
  const caixa = lerSaldo(form.caixa)
  const investido = lerSaldo(form.investido)
  if (caixa !== null && investido !== null) return { ok: true, saldos: { caixa, investido } }
  return {
    ok: false,
    erros: {
      ...(caixa === null && { caixa: MENSAGEM }),
      ...(investido === null && { investido: MENSAGEM }),
    },
  }
}
