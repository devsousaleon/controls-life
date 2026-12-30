import { somarDias, somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { dataNoMes } from './livro'
import { ateODia, faturaEmAberto, valorComSinal } from './resumo'
import type { DatasDoCartao, Lancamento, Livro } from './tipos'

/** Dias antes do vencimento em que o lembrete aparece. */
const ANTECEDENCIA = 3

const mesDe = (data: string) => data.slice(0, 7)

/** Fechamento mais recente. Compras do próprio dia já ficam para a fatura seguinte. */
export function ultimoFechamento({ fechamento }: DatasDoCartao, hoje: string): string {
  const doMes = dataNoMes(mesDe(hoje), fechamento)
  return doMes <= hoje ? doMes : dataNoMes(somarMeses(mesDe(hoje), -1), fechamento)
}

const fechamentoSeguinte = ({ fechamento }: DatasDoCartao, data: string) =>
  dataNoMes(somarMeses(mesDe(data), 1), fechamento)

/** Primeiro dia de vencimento depois do fechamento. */
export function vencimentoDe({ vencimento }: DatasDoCartao, fechamento: string): string {
  const noMesmoMes = dataNoMes(mesDe(fechamento), vencimento)
  return noMesmoMes > fechamento ? noMesmoMes : dataNoMes(somarMeses(mesDe(fechamento), 1), vencimento)
}

/** Compras menos estornos, sem os pagamentos. */
const somarCompras = (lancamentos: Lancamento[]) =>
  lancamentos.reduce((soma, l) => (l.pagamento === 'cartao' ? soma - valorComSinal(l) : soma), 0)

export interface Faturas {
  /** Já fechou e falta pagar. */
  fechada: { valor: number; vencimento: string }
  /** Ainda recebe compras. `agendado` são as parcelas que entram nela até fechar. */
  atual: { valor: number; agendado: number; fechamento: string; vencimento: string }
}

/** Divide a fatura em aberto entre a que já fechou e a atual. Os pagamentos quitam primeiro a mais antiga. */
export function separarFaturas(lancamentos: Lancamento[], datas: DatasDoCartao, hoje: string): Faturas {
  const anterior = ultimoFechamento(datas, hoje)
  const proximo = fechamentoSeguinte(datas, anterior)
  const total = faturaEmAberto(ateODia(lancamentos, hoje))
  const recentes = somarCompras(lancamentos.filter((l) => l.data >= anterior && l.data <= hoje))
  const fechada = Math.max(0, total - Math.max(0, recentes))
  return {
    fechada: { valor: fechada, vencimento: vencimentoDe(datas, anterior) },
    atual: {
      valor: total - fechada,
      agendado: somarCompras(lancamentos.filter((l) => l.data > hoje && l.data < proximo)),
      fechamento: proximo,
      vencimento: vencimentoDe(datas, proximo),
    },
  }
}

/** Parcelas que ainda vão entrar, somadas pelo mês em que a fatura vence. Sem as datas, pelo mês da parcela. */
export function parcelasFuturas({ lancamentos, cartao }: Pick<Livro, 'lancamentos' | 'cartao'>, hoje: string) {
  const meses = new Map<string, number>()
  for (const l of lancamentos) {
    if (l.data <= hoje || l.pagamento !== 'cartao') continue
    // O fechamento seguinte à compra é um mês depois do último antes dela.
    const vence = cartao ? vencimentoDe(cartao, fechamentoSeguinte(cartao, ultimoFechamento(cartao, l.data))) : l.data
    meses.set(mesDe(vence), (meses.get(mesDe(vence)) ?? 0) - valorComSinal(l))
  }
  return [...meses].map(([mes, valor]) => ({ mes, valor })).sort((a, b) => a.mes.localeCompare(b.mes))
}

export interface LembreteFatura {
  /** Muda no dia do vencimento, para avisar de novo. */
  id: string
  valor: number
  vencimento: string
}

export function lembreteDaFatura({ lancamentos, cartao }: Livro, hoje: string): LembreteFatura | null {
  if (!cartao) return null
  const { valor, vencimento } = separarFaturas(lancamentos, cartao, hoje).fechada
  if (valor <= 0 || hoje < somarDias(vencimento, -ANTECEDENCIA)) return null
  return { id: `${vencimento}:${hoje < vencimento ? 'antes' : 'dia'}`, valor, vencimento }
}
