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

/** Uma categoria criada ou ajustada pela pessoa. */
export interface Categoria {
  nome: string
  /** Cor em hexadecimal, como "#d9703f". */
  cor: string
}

/** Investimento e resgate usam a mesma lista, para a mesma caixinha aparecer nos dois. */
export type GrupoCategoria = 'gasto' | 'ganho' | 'investimento'
export const GRUPOS: readonly GrupoCategoria[] = ['gasto', 'ganho', 'investimento']
export type Categorias = Record<GrupoCategoria, Categoria[]>

export const grupoDoTipo = (tipo: TipoLancamento): GrupoCategoria => (tipo === 'resgate' ? 'investimento' : tipo)

/** Categoria aprendida na importação: o mesmo lugar recebe a categoria que a pessoa escolheu. */
export interface RegraCategoria {
  /** De `chaveDoEstabelecimento`, como "ifood". */
  chave: string
  tipo: TipoLancamento
  categoria: string
}

/** Objetivo de dinheiro guardado numa categoria de investimento. */
export interface Meta {
  id: string
  nome: string
  /** Centavos. */
  alvo: number
  /** Mês em que a meta deve ser alcançada, "AAAA-MM". */
  prazo: string
  /** Categoria de investimento cujos investimentos e resgates contam para a meta. */
  categoria: string
  /** Quanto já estava guardado quando a meta foi criada. */
  guardadoAntes: number
  /** "AAAA-MM-DD". Só contam os lançamentos a partir deste dia. */
  criadaEm: string
}

/** Registro de um "Ajustar saldos": o que o banco mostrava e o que o app tinha calculado. */
export interface Conferencia {
  /** "AAAA-MM-DD" */
  data: string
  informado: Saldos
  calculado: Saldos
}

export interface Livro {
  /** O que já existia antes dos lançamentos registrados. */
  inicial: Saldos
  lancamentos: Lancamento[]
  fixos: LancamentoFixo[]
  categorias: Categorias
  /** Limite de gasto por mês, em centavos, por categoria de gasto. */
  limites: Record<string, number>
  regras: RegraCategoria[]
  metas: Meta[]
  /** Do mais antigo ao mais recente. */
  conferencias: Conferencia[]
}

/** Categorias sugeridas para quem está começando. */
export const CATEGORIAS: Record<GrupoCategoria, readonly string[]> = {
  gasto: [
    'Moradia', 'Mercado', 'Restaurantes', 'Transporte', 'Saúde',
    'Educação', 'Lazer', 'Compras', 'Assinaturas', 'Outros',
  ],
  ganho: ['Salário', 'Renda extra', 'Presente', 'Outros'],
  investimento: ['Caixinha', 'Renda fixa', 'Ações', 'Outros'],
}

/** Categoria que sempre existe: recebe o que não tem categoria melhor. */
export const OUTROS = 'Outros'

/** Cores para escolher numa categoria, legíveis nos temas claro e escuro. */
export const PALETA = [
  '#d9703f', '#2fa274', '#6f8bea', '#c9a227', '#b5579b',
  '#3a9fb5', '#8a6fdb', '#d4574f', '#6b9a3a', '#8a8f98',
] as const

const categoriasPadrao = (nomes: readonly string[], deslocamento = 0): Categoria[] =>
  nomes.map((nome, i) => ({ nome, cor: nome === OUTROS ? '#8a8f98' : PALETA[(i + deslocamento) % (PALETA.length - 1)]! }))

export const CATEGORIAS_PADRAO: Categorias = {
  gasto: categoriasPadrao(CATEGORIAS.gasto),
  ganho: categoriasPadrao(CATEGORIAS.ganho, 1),
  investimento: categoriasPadrao(CATEGORIAS.investimento, 2),
}

export const DADOS_INICIAIS: Livro = {
  inicial: { caixa: 0, investido: 0 },
  lancamentos: [],
  fixos: [],
  categorias: CATEGORIAS_PADRAO,
  limites: {},
  regras: [],
  metas: [],
  conferencias: [],
}
