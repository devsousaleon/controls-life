import { normalizar } from '../../../compartilhado/funcionalidades/normalizar'
import { CATEGORIAS, type LimiteCategoria, type Livro, type TipoLancamento } from './tipos'

const RESERVA = 'Outros'

/** Categorias prontas e as criadas pela pessoa, com "Outros" sempre no fim. */
export const categoriasDe = ({ categorias }: Pick<Livro, 'categorias'>, tipo: TipoLancamento): string[] => [
  ...CATEGORIAS[tipo].filter((nome) => nome !== RESERVA),
  ...categorias[tipo],
  RESERVA,
]

export const categoriaExiste = (livro: Livro, tipo: TipoLancamento, nome: string) =>
  categoriasDe(livro, tipo).some((c) => normalizar(c) === normalizar(nome))

export const criarCategoria = (livro: Livro, tipo: TipoLancamento, nome: string): Livro =>
  categoriaExiste(livro, tipo, nome)
    ? livro
    : { ...livro, categorias: { ...livro.categorias, [tipo]: [...livro.categorias[tipo], nome.trim()] } }

/** Remove uma categoria criada pela pessoa. O que estava nela passa para "Outros". */
export function removerCategoria(livro: Livro, tipo: TipoLancamento, nome: string): Livro {
  if (!livro.categorias[tipo].includes(nome)) return livro
  const trocar = <T extends { tipo: TipoLancamento; categoria: string }>(item: T): T =>
    item.tipo === tipo && item.categoria === nome ? { ...item, categoria: RESERVA } : item
  return {
    ...livro,
    lancamentos: livro.lancamentos.map(trocar),
    fixos: livro.fixos.map(trocar),
    categorias: { ...livro.categorias, [tipo]: livro.categorias[tipo].filter((c) => c !== nome) },
    limites: tipo === 'gasto' ? livro.limites.filter((l) => l.categoria !== nome) : livro.limites,
  }
}

export const definirLimites = (livro: Livro, limites: LimiteCategoria[]): Livro => ({ ...livro, limites })

/** Troca a categoria de vários lançamentos do mesmo tipo de uma vez. */
export function recategorizar(livro: Livro, ids: ReadonlySet<string>, tipo: TipoLancamento, categoria: string): Livro {
  return {
    ...livro,
    lancamentos: livro.lancamentos.map((l) =>
      ids.has(l.id) && l.tipo === tipo ? { ...l, categoria } : l,
    ),
  }
}

export interface Sugestao {
  nome: string
  categoria: string
}

/** Nomes já usados em um tipo, do mais recente ao mais antigo, com a última categoria de cada um. */
export function sugestoesDeNome({ lancamentos }: Livro, tipo: TipoLancamento): Sugestao[] {
  const vistos = new Map<string, Sugestao>()
  for (const l of lancamentos.filter((i) => i.tipo === tipo).sort((a, b) => b.data.localeCompare(a.data))) {
    const chave = normalizar(l.nome)
    if (!vistos.has(chave)) vistos.set(chave, { nome: l.nome, categoria: l.categoria })
  }
  return [...vistos.values()]
}
