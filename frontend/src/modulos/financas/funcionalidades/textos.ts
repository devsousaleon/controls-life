import type { FiltroTipo } from '../dominio/resumo'
import type { TipoLancamento } from '../dominio/tipos'

export const NOMES_FILTRO: Record<Exclude<FiltroTipo, 'todos'>, string> = {
  gasto: 'Gastos',
  ganho: 'Ganhos',
  investimento: 'Investimentos',
  resgate: 'Resgates',
  investido: 'Investido e resgatado',
}

export const NOMES_TIPO: Record<TipoLancamento, string> = {
  gasto: 'Gasto',
  ganho: 'Ganho',
  investimento: 'Investimento',
  resgate: 'Resgate',
}

export const ACOES_TIPO: Record<TipoLancamento, string> = {
  gasto: 'Lançar gasto',
  ganho: 'Lançar ganho',
  investimento: 'Lançar investimento',
  resgate: 'Lançar resgate',
}

export const PERGUNTAS: Record<TipoLancamento, string> = {
  gasto: 'Com o que você gastou?',
  ganho: 'De onde veio?',
  investimento: 'Onde você guardou?',
  resgate: 'De onde você resgatou?',
}

export const EXPLICACOES: Partial<Record<TipoLancamento, string>> = {
  investimento: 'Sai do caixa e entra no total investido. Não conta como gasto.',
  resgate: 'Sai do total investido e volta para o caixa. Não conta como ganho.',
}
