import { lerDinheiro } from '../dominio/dinheiro'
import type { Saldos } from '../dominio/tipos'

export type ErrosSaldos = Partial<Record<keyof Saldos, string>>

export type ResultadoSaldos = { ok: true; saldos: Saldos } | { ok: false; erros: ErrosSaldos }

const MENSAGEM = 'Informe um valor, como 1.250,00.'

export function validarSaldos(form: Record<keyof Saldos, string>): ResultadoSaldos {
  const caixa = lerDinheiro(form.caixa)
  const investido = lerDinheiro(form.investido)
  if (caixa !== null && investido !== null) return { ok: true, saldos: { caixa, investido } }
  return {
    ok: false,
    erros: {
      ...(caixa === null && { caixa: MENSAGEM }),
      ...(investido === null && { investido: MENSAGEM }),
    },
  }
}
