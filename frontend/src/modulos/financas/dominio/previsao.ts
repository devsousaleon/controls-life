import { separarFaturas } from './cartao'
import { dataNoMes } from './livro'
import { ateODia, faturaEmAberto, saldosAtuais, valorComSinal } from './resumo'
import type { Livro } from './tipos'

export interface Previsao {
  /** Último dia do mês. */
  fim: string
  caixa: number
  ganhos: number
  gastos: number
  /** Investimentos menos resgates. */
  investido: number
  fatura: number
  /** O que deve restar no caixa. */
  final: number
}

/** Como o caixa deve terminar o mês, contando só o que já se sabe: os fixos que faltam e a fatura. */
export function preverFimDoMes(livro: Livro, hoje: string): Previsao {
  const mes = hoje.slice(0, 7)
  const fim = dataNoMes(mes, 31)
  const { caixa } = saldosAtuais(livro)
  const faltam = livro.fixos
    .filter((fixo) => fixo.ultimoMes < mes)
    .map((fixo) => ({ ...fixo, data: dataNoMes(mes, fixo.dia) }))
    .filter(({ data }) => data > hoje)
  const daConta = (tipo: string) =>
    faltam.reduce((soma, f) => (f.tipo === tipo && f.pagamento === 'conta' ? soma + f.valor : soma), 0)

  const ganhos = daConta('ganho')
  const gastos = daConta('gasto')
  const investido = daConta('investimento') - daConta('resgate')

  // Um pagamento de fatura fixo não entra: a própria fatura já é descontada.
  let fatura = faturaEmAberto(ateODia(livro.lancamentos, hoje))
  if (livro.cartao) {
    const { fechada, atual } = separarFaturas(livro.lancamentos, livro.cartao, hoje)
    const fixosNoCartao = faltam.reduce(
      (soma, f) => (f.pagamento === 'cartao' && f.data < atual.fechamento ? soma - valorComSinal(f) : soma),
      0,
    )
    fatura =
      (fechada.vencimento <= fim ? fechada.valor : 0) +
      (atual.vencimento <= fim ? atual.valor + atual.agendado + fixosNoCartao : 0)
  }
  fatura = Math.max(0, fatura)
  return { fim, caixa, ganhos, gastos, investido, fatura, final: caixa + ganhos - gastos - investido - fatura }
}
