export const TIPOS = ['gasto', 'ganho', 'investimento', 'resgate'] as const
export type TipoLancamento = (typeof TIPOS)[number]

/** O que a pessoa informa. Valores sempre em centavos, para não haver erro de arredondamento. */
export interface CamposLancamento {
  tipo: TipoLancamento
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

/** O que se pode mudar em um lançamento fixo já criado. */
export type CamposFixo = Omit<LancamentoFixo, 'id' | 'ultimoMes'>

/** Quanto a pessoa quer gastar por mês, no máximo, em uma categoria de gasto. */
export interface LimiteCategoria {
  categoria: string
  valor: number
}

export interface Livro {
  /** O que já existia antes dos lançamentos registrados. */
  inicial: Saldos
  lancamentos: Lancamento[]
  fixos: LancamentoFixo[]
  /** Categorias criadas pela pessoa, além das prontas. */
  categorias: Record<TipoLancamento, string[]>
  limites: LimiteCategoria[]
}

export const DADOS_INICIAIS: Livro = {
  inicial: { caixa: 0, investido: 0 },
  lancamentos: [],
  fixos: [],
  categorias: { gasto: [], ganho: [], investimento: [], resgate: [] },
  limites: [],
}

export const CATEGORIAS: Record<TipoLancamento, readonly string[]> = {
  gasto: [
    'Moradia', 'Mercado', 'Restaurantes', 'Transporte', 'Saúde',
    'Educação', 'Lazer', 'Compras', 'Assinaturas', 'Outros',
  ],
  ganho: ['Salário', 'Renda extra', 'Presente', 'Outros'],
  investimento: ['Caixinha', 'Renda fixa', 'Ações', 'Outros'],
  resgate: ['Caixinha', 'Renda fixa', 'Ações', 'Outros'],
}
