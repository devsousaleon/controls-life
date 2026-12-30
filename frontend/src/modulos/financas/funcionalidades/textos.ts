import type { FiltroTipo } from '../dominio/resumo'
import type { Pagamento, TipoLancamento } from '../dominio/tipos'

export const NOMES_FILTRO: Record<Exclude<FiltroTipo, 'todos'>, string> = {
  gasto: 'Gastos',
  ganho: 'Ganhos',
  investimento: 'Investimentos',
  resgate: 'Resgates',
  fatura: 'Faturas pagas',
  investido: 'Investido e resgatado',
}

export const NOMES_TIPO: Record<TipoLancamento, string> = {
  gasto: 'Gasto',
  ganho: 'Ganho',
  investimento: 'Investimento',
  resgate: 'Resgate',
  fatura: 'Fatura',
}

export const NOMES_PAGAMENTO: Record<Pagamento, string> = {
  conta: 'Conta',
  cartao: 'Cartão',
}

export const EXPLICACOES_PAGAMENTO: Record<Pagamento, string> = {
  conta: 'Pix, débito ou boleto. Sai do caixa na hora.',
  cartao: 'Não sai do caixa agora: entra na fatura em aberto.',
}

export const ACOES_TIPO: Record<TipoLancamento, string> = {
  gasto: 'Lançar gasto',
  ganho: 'Lançar ganho',
  investimento: 'Lançar investimento',
  resgate: 'Lançar resgate',
  fatura: 'Lançar pagamento',
}

export const PERGUNTAS: Record<TipoLancamento, string> = {
  gasto: 'Com o que você gastou?',
  ganho: 'De onde veio?',
  investimento: 'Onde você guardou?',
  resgate: 'De onde você resgatou?',
  fatura: 'Qual fatura você pagou?',
}

export const EXPLICACOES: Partial<Record<TipoLancamento, string>> = {
  investimento: 'Sai do caixa e entra no total investido. Não conta como gasto.',
  resgate: 'Sai do total investido e volta para o caixa. Não conta como ganho.',
  fatura: 'Sai do caixa e abate a fatura em aberto. Não conta como gasto, porque as compras já contaram.',
}
