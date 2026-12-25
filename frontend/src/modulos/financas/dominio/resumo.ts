import type { Lancamento, Livro, Saldos, TipoLancamento } from './tipos'

/** Efeito de cada tipo. Guardar dinheiro tira do caixa e soma no investido, mas não é gasto. */
const EFEITO: Record<TipoLancamento, Saldos> = {
  ganho: { caixa: 1, investido: 0 },
  gasto: { caixa: -1, investido: 0 },
  investimento: { caixa: -1, investido: 1 },
  resgate: { caixa: 1, investido: -1 },
}

type Movimento = Pick<Lancamento, 'tipo' | 'valor'>

export const efeitoNoCaixa = ({ tipo, valor }: Movimento) => EFEITO[tipo].caixa * valor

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

/** Quanto há em caixa e investido depois de todos os lançamentos. */
export function saldosAtuais({ inicial, lancamentos }: Pick<Livro, 'inicial' | 'lancamentos'>): Saldos {
  return lancamentos.reduce(
    (saldos, { tipo, valor }) => ({
      caixa: saldos.caixa + EFEITO[tipo].caixa * valor,
      investido: saldos.investido + EFEITO[tipo].investido * valor,
    }),
    inicial,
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
  /** Quanto o caixa mudou no período. */
  sobra: number
}

export function resumir(lancamentos: Movimento[]): ResumoPeriodo {
  const somar = (tipo: TipoLancamento) =>
    lancamentos.reduce((soma, l) => (l.tipo === tipo ? soma + l.valor : soma), 0)
  const ganhos = somar('ganho')
  const gastos = somar('gasto')
  const investido = somar('investimento') - somar('resgate')
  return { ganhos, gastos, investido, sobra: ganhos - gastos - investido }
}

/** Gastos somados por categoria, do maior para o menor. */
export function gastosPorCategoria(lancamentos: Lancamento[]): { nome: string; valor: number }[] {
  const totais = new Map<string, number>()
  for (const { tipo, categoria, valor } of lancamentos) {
    if (tipo === 'gasto') totais.set(categoria, (totais.get(categoria) ?? 0) + valor)
  }
  return [...totais].map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor)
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
