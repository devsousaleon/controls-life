import { CATEGORIA_RESERVA, type Livro, type TipoLancamento } from './tipos'

const comparavel = (texto: string) =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

/** Procura sem diferenciar acentos nem maiúsculas. */
export const categoriaExiste = ({ categorias }: Livro, tipo: TipoLancamento, nome: string) =>
  categorias[tipo].some((c) => comparavel(c) === comparavel(nome))

const comLista = (livro: Livro, tipo: TipoLancamento, lista: string[]): Livro => ({
  ...livro,
  categorias: { ...livro.categorias, [tipo]: lista },
})

/** Troca a categoria dos lançamentos e dos fixos de um tipo. */
function trocar(livro: Livro, tipo: TipoLancamento, de: string, para: string): Livro {
  const mudar = <T extends { tipo: TipoLancamento; categoria: string }>(item: T): T =>
    item.tipo === tipo && item.categoria === de ? { ...item, categoria: para } : item
  return { ...livro, lancamentos: livro.lancamentos.map(mudar), fixos: livro.fixos.map(mudar) }
}

/** Acrescenta antes de "Outros", que fica sempre no fim. */
export function criarCategoria(livro: Livro, tipo: TipoLancamento, nome: string): Livro {
  if (!nome.trim() || categoriaExiste(livro, tipo, nome)) return livro
  const outras = livro.categorias[tipo].filter((c) => c !== CATEGORIA_RESERVA)
  return comLista(livro, tipo, [...outras, nome.trim(), CATEGORIA_RESERVA])
}

/** Muda o nome também em tudo que já usa a categoria. "Outros" não muda. */
export function renomearCategoria(livro: Livro, tipo: TipoLancamento, de: string, para: string): Livro {
  const novo = para.trim()
  const repetida = comparavel(de) !== comparavel(novo) && categoriaExiste(livro, tipo, novo)
  if (!novo || repetida || de === CATEGORIA_RESERVA || !livro.categorias[tipo].includes(de)) return livro
  const lista = livro.categorias[tipo].map((c) => (c === de ? novo : c))
  const trocado = trocar(comLista(livro, tipo, lista), tipo, de, novo)
  const limite = livro.limites[de]
  if (tipo !== 'gasto' || limite === undefined) return trocado
  return definirLimite(definirLimite(trocado, de, null), novo, limite)
}

/** Limite de gasto por mês. null tira o limite. */
export function definirLimite(livro: Livro, categoria: string, valor: number | null): Livro {
  const { [categoria]: _, ...limites } = livro.limites
  return { ...livro, limites: valor === null ? limites : { ...limites, [categoria]: valor } }
}

/** Remove da lista. O que estava na categoria passa para "Outros". */
export function removerCategoria(livro: Livro, tipo: TipoLancamento, nome: string): Livro {
  if (nome === CATEGORIA_RESERVA || !livro.categorias[tipo].includes(nome)) return livro
  const lista = livro.categorias[tipo].filter((c) => c !== nome)
  const trocado = trocar(comLista(livro, tipo, lista), tipo, nome, CATEGORIA_RESERVA)
  return tipo === 'gasto' ? definirLimite(trocado, nome, null) : trocado
}

/** Quantos lançamentos usam cada categoria de um tipo. */
export function usoDasCategorias({ lancamentos }: Livro, tipo: TipoLancamento): ReadonlyMap<string, number> {
  const uso = new Map<string, number>()
  for (const l of lancamentos) if (l.tipo === tipo) uso.set(l.categoria, (uso.get(l.categoria) ?? 0) + 1)
  return uso
}
