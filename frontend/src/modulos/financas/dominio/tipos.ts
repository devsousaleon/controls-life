/** "fatura" é o pagamento da fatura do cartão. */
export const TIPOS = ['gasto', 'ganho', 'investimento', 'resgate', 'fatura'] as const
export type TipoLancamento = (typeof TIPOS)[number]

/** Conta é Pix, débito ou boleto: mexe no caixa na hora. Cartão vai para a fatura em aberto. */
export const PAGAMENTOS = ['conta', 'cartao'] as const
export type Pagamento = (typeof PAGAMENTOS)[number]

/** No cartão só há compras e estornos; o resto sempre passa pela conta. */
export const pagamentoValido = (tipo: TipoLancamento, pagamento: Pagamento): Pagamento =>
  tipo === 'gasto' || tipo === 'ganho' ? pagamento : 'conta'

/** O que a pessoa informa. Valores sempre em centavos, para não haver erro de arredondamento. */
export interface CamposLancamento {
  tipo: TipoLancamento
  pagamento: Pagamento
  nome: string
  valor: number
  categoria: string
  /** "AAAA-MM-DD" */
  data: string
  observacao: string
}

export interface Lancamento extends CamposLancamento {
  id: string
  /** Lançamento fixo que gerou este, se houver. */
  fixoId: string | null
  /** Presente nas compras parceladas. As parcelas da mesma compra têm o mesmo `compraId`. */
  parcela?: Parcela
}

export interface Parcela {
  compraId: string
  numero: number
  total: number
}

/** Modelo de um lançamento que se repete todo mês. */
export interface LancamentoFixo extends Omit<CamposLancamento, 'data'> {
  id: string
  dia: number
  /** Último mês já lançado, "AAAA-MM". */
  ultimoMes: string
}

export interface Saldos {
  caixa: number
  investido: number
}

/** Dias do mês em que a fatura fecha e vence. */
export interface DatasDoCartao {
  fechamento: number
  vencimento: number
}

export interface Livro {
  /** O que já existia antes dos lançamentos registrados. */
  inicial: Saldos
  lancamentos: Lancamento[]
  fixos: LancamentoFixo[]
  /** Categorias de cada tipo, na ordem em que aparecem. "Outros" está sempre presente. */
  categorias: Record<TipoLancamento, string[]>
  /** null enquanto a pessoa não informar. */
  cartao: DatasDoCartao | null
  /** Quanto gastar por mês em cada categoria de gasto, em centavos. */
  limites: Record<string, number>
  /** Lembretes de fatura já notificados ou dispensados. */
  avisos: string[]
}

/** Recebe o que fica sem categoria. Não pode ser removida nem renomeada. */
export const CATEGORIA_RESERVA = 'Outros'

/** Tipos em que a pessoa escolhe a categoria. O pagamento da fatura não precisa de uma. */
export const TIPOS_COM_CATEGORIA = TIPOS.filter((tipo) => tipo !== 'fatura')

/** As que já vêm prontas. A pessoa pode mudar todas, menos "Outros". */
export const CATEGORIAS_INICIAIS: Record<TipoLancamento, string[]> = {
  gasto: [
    'Moradia', 'Mercado', 'Restaurantes', 'Transporte', 'Saúde',
    'Educação', 'Lazer', 'Compras', 'Assinaturas', 'Outros',
  ],
  ganho: ['Salário', 'Renda extra', 'Presente', 'Outros'],
  investimento: ['Caixinha', 'Renda fixa', 'Ações', 'Outros'],
  resgate: ['Caixinha', 'Renda fixa', 'Ações', 'Outros'],
  fatura: ['Outros'],
}

export const DADOS_INICIAIS: Livro = {
  inicial: { caixa: 0, investido: 0 },
  lancamentos: [],
  fixos: [],
  categorias: CATEGORIAS_INICIAIS,
  cartao: null,
  limites: {},
  avisos: [],
}
