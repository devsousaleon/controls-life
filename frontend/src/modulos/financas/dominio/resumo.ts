import type { Lancamento, Livro, Saldos, TipoLancamento } from './tipos'

/** Efeito de cada tipo. Guardar dinheiro tira do caixa e soma no investido, mas não é gasto. */
const EFEITO: Record<TipoLancamento, Saldos> = {
  ganho: { caixa: 1, investido: 0 },
  gasto: { caixa: -1, investido: 0 },
  investimento: { caixa: -1, investido: 1 },
  resgate: { caixa: 1, investido: -1 },
  // As compras já contaram como gasto; aqui o dinheiro só sai da conta.
  fatura: { caixa: -1, investido: 0 },
}

type Movimento = Pick<Lancamento, 'tipo' | 'valor' | 'pagamento'>

/** O valor com o sinal de entrada ou saída, seja na conta ou no cartão. */
export const valorComSinal = ({ tipo, valor }: Pick<Movimento, 'tipo' | 'valor'>) => EFEITO[tipo].caixa * valor

/** Quanto o caixa muda. O que é do cartão só sai quando a fatura é paga. */
export const efeitoNoCaixa = (movimento: Movimento) =>
  movimento.pagamento === 'cartao' ? 0 : valorComSinal(movimento)

/** Filtro da lista: um tipo ou "investido", que junta investimentos e resgates como no resumo. */
export type FiltroTipo = 'todos' | TipoLancamento | 'investido'

export const passaNoFiltro = ({ tipo }: Pick<Lancamento, 'tipo'>, filtro: FiltroTipo): boolean =>
  filtro === 'todos' ||
  tipo === filtro ||
  (filtro === 'investido' && (tipo === 'investimento' || tipo === 'resgate'))

/** O que a pessoa clicou no resumo e em "Com o que gastei". Categoria null mostra todas. */
export interface Filtro {
  tipo: FiltroTipo
  categoria: string | null
}

export const SEM_FILTRO: Filtro = { tipo: 'todos', categoria: null }

/** A categoria vale só para gastos: o mesmo nome pode existir em outro tipo. */
export const passaNosFiltros = (lancamento: Pick<Lancamento, 'tipo' | 'categoria'>, { tipo, categoria }: Filtro) =>
  passaNoFiltro(lancamento, tipo) &&
  (categoria === null || (lancamento.tipo === 'gasto' && lancamento.categoria === categoria))

const combinam = (tipo: FiltroTipo) => tipo === 'todos' || tipo === 'gasto'

/** Os dois filtros juntos nunca se anulam: escolher um tira o outro se não combinarem. */
export const filtrarTipo = ({ categoria }: Filtro, tipo: FiltroTipo): Filtro => ({
  tipo,
  categoria: combinam(tipo) ? categoria : null,
})

export const filtrarCategoria = ({ tipo }: Filtro, categoria: string | null): Filtro => ({
  tipo: categoria === null || combinam(tipo) ? tipo : 'todos',
  categoria,
})

/** O que já aconteceu até o dia, sem as parcelas que ainda vão entrar. */
export const ateODia = (lancamentos: Lancamento[], dia: string) => lancamentos.filter(({ data }) => data <= dia)

/** Quanto há em caixa e investido depois de todos os lançamentos. */
export function saldosAtuais({ inicial, lancamentos }: Pick<Livro, 'inicial' | 'lancamentos'>): Saldos {
  return lancamentos.reduce(
    (saldos, lancamento) => ({
      caixa: saldos.caixa + efeitoNoCaixa(lancamento),
      investido: saldos.investido + EFEITO[lancamento.tipo].investido * lancamento.valor,
    }),
    inicial,
  )
}

/**
 * Quanto falta pagar do cartão: compras menos estornos e pagamentos. Negativo é crédito.
 *
 * Um pagamento nunca deixa crédito: o que passa do valor em aberto quitou compras que não foram
 * registradas aqui, e não pode descontar das próximas.
 */
export function faturaEmAberto(lancamentos: Pick<Lancamento, 'tipo' | 'valor' | 'pagamento' | 'data'>[]): number {
  return lancamentos
    .filter((l) => l.tipo === 'fatura' || l.pagamento === 'cartao')
    // No mesmo dia, as compras vêm antes do pagamento.
    .sort((a, b) => a.data.localeCompare(b.data) || Number(a.tipo === 'fatura') - Number(b.tipo === 'fatura'))
    .reduce(
      (aberto, l) => (l.tipo === 'fatura' ? Math.min(aberto, Math.max(0, aberto - l.valor)) : aberto - valorComSinal(l)),
      0,
    )
}

/** Lançamentos de um mês ("AAAA-MM") ou ano ("AAAA"), do mais recente ao mais antigo. */
export function lancamentosDe(lancamentos: Lancamento[], periodo: string): Lancamento[] {
  return lancamentos
    .filter(({ data }) => data.startsWith(`${periodo}-`))
    .sort((a, b) => b.data.localeCompare(a.data))
}

export interface ResumoPeriodo {
  ganhos: number
  gastos: number
  /** Investimentos menos resgates. */
  investido: number
  /** Quanto o caixa mudou no período. Compras no cartão não contam; faturas pagas, sim. */
  sobra: number
}

export function resumir(lancamentos: Movimento[]): ResumoPeriodo {
  const somar = (tipo: TipoLancamento) =>
    lancamentos.reduce((soma, l) => (l.tipo === tipo ? soma + l.valor : soma), 0)
  const ganhos = somar('ganho')
  const gastos = somar('gasto')
  const investido = somar('investimento') - somar('resgate')
  return { ganhos, gastos, investido, sobra: lancamentos.reduce((soma, l) => soma + efeitoNoCaixa(l), 0) }
}

/** Gastos somados por categoria, do maior para o menor. */
export function gastosPorCategoria(lancamentos: Lancamento[]): { nome: string; valor: number }[] {
  const totais = new Map<string, number>()
  for (const { tipo, categoria, valor } of lancamentos) {
    if (tipo === 'gasto') totais.set(categoria, (totais.get(categoria) ?? 0) + valor)
  }
  return [...totais].map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor)
}

export interface UsoDoLimite {
  categoria: string
  gasto: number
  limite: number
}

/** Quanto do limite de cada categoria já foi usado, do mais perto de estourar ao mais folgado. */
export function usoDosLimites(lancamentos: Lancamento[], limites: Livro['limites']): UsoDoLimite[] {
  const gastos = new Map(gastosPorCategoria(lancamentos).map(({ nome, valor }) => [nome, valor]))
  return Object.entries(limites)
    .map(([categoria, limite]) => ({ categoria, limite, gasto: gastos.get(categoria) ?? 0 }))
    .sort((a, b) => b.gasto / b.limite - a.gasto / a.limite)
}

export interface ResumoMes extends ResumoPeriodo {
  /** "AAAA-MM" */
  mes: string
  temRegistro: boolean
}

export function resumoPorMes(lancamentos: Lancamento[], ano: string): ResumoMes[] {
  return Array.from({ length: 12 }, (_, i) => {
    const mes = `${ano}-${String(i + 1).padStart(2, '0')}`
    const doMes = lancamentosDe(lancamentos, mes)
    return { mes, temRegistro: doMes.length > 0, ...resumir(doMes) }
  })
}
