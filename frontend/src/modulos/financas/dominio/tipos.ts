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

export interface Livro {
  /** O que já existia antes dos lançamentos registrados. */
  inicial: Saldos
  lancamentos: Lancamento[]
  fixos: LancamentoFixo[]
  /** Categorias de cada tipo, na ordem em que aparecem. "Outros" está sempre presente. */
  categorias: Record<TipoLancamento, string[]>
}

/** Recebe o que fica sem categoria. Não pode ser removida nem renomeada. */
export const CATEGORIA_RESERVA = 'Outros'

/** As que já vêm prontas. A pessoa pode mudar todas, menos "Outros". */
export const CATEGORIAS_INICIAIS: Record<TipoLancamento, string[]> = {
  gasto: [
    'Moradia', 'Mercado', 'Restaurantes', 'Transporte', 'Saúde',
    'Educação', 'Lazer', 'Compras', 'Assinaturas', 'Outros',
  ],
  ganho: ['Salário', 'Renda extra', 'Presente', 'Outros'],
  investimento: ['Caixinha', 'Renda fixa', 'Ações', 'Outros'],
  resgate: ['Caixinha', 'Renda fixa', 'Ações', 'Outros'],
}

export const DADOS_INICIAIS: Livro = {
  inicial: { caixa: 0, investido: 0 },
  lancamentos: [],
  fixos: [],
  categorias: CATEGORIAS_INICIAIS,
}
