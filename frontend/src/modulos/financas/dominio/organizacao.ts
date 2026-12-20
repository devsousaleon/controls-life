import {
  grupoDoTipo,
  OUTROS,
  type Categoria,
  type GrupoCategoria,
  type Livro,
  type Meta,
  type RegraCategoria,
  type TipoLancamento,
} from './tipos'

/** Categorias que a pessoa pode escolher para um tipo de lançamento. */
export const categoriasDoTipo = (livro: Pick<Livro, 'categorias'>, tipo: TipoLancamento): Categoria[] =>
  livro.categorias[grupoDoTipo(tipo)]

/** Cor da categoria; uma categoria que não existe mais fica cinza. */
export function corDaCategoria(livro: Pick<Livro, 'categorias'>, tipo: TipoLancamento, nome: string): string {
  return categoriasDoTipo(livro, tipo).find((c) => c.nome === nome)?.cor ?? '#8a8f98'
}

const doGrupo = (grupo: GrupoCategoria) => (tipo: TipoLancamento) => grupoDoTipo(tipo) === grupo

export type ErroCategoria = 'nome-vazio' | 'ja-existe' | 'protegida'

/** Cria uma categoria no fim da lista, antes de "Outros". */
export function criarCategoria(livro: Livro, grupo: GrupoCategoria, nova: Categoria): Livro | ErroCategoria {
  const nome = nova.nome.trim()
  if (!nome) return 'nome-vazio'
  const lista = livro.categorias[grupo]
  if (lista.some((c) => c.nome.toLowerCase() === nome.toLowerCase())) return 'ja-existe'
  const outros = lista.filter((c) => c.nome === OUTROS)
  const demais = lista.filter((c) => c.nome !== OUTROS)
  return { ...livro, categorias: { ...livro.categorias, [grupo]: [...demais, { nome, cor: nova.cor }, ...outros] } }
}

/**
 * Leva tudo o que usa a categoria `de` para `para`: lançamentos, fixos, regras, limites e metas.
 * Os limites das duas se somam.
 */
function moverCategoria(livro: Livro, grupo: GrupoCategoria, de: string, para: string): Livro {
  const noGrupo = doGrupo(grupo)
  const trocar = <T extends { tipo: TipoLancamento; categoria: string }>(item: T): T =>
    noGrupo(item.tipo) && item.categoria === de ? { ...item, categoria: para } : item

  let { limites, metas } = livro
  if (grupo === 'gasto' && de in limites) {
    const { [de]: limite = 0, ...resto } = limites
    limites = { ...resto, [para]: (resto[para] ?? 0) + limite }
  }
  if (grupo === 'investimento') {
    metas = metas.map((m) => (m.categoria === de ? { ...m, categoria: para } : m))
  }
  return {
    ...livro,
    lancamentos: livro.lancamentos.map(trocar),
    fixos: livro.fixos.map(trocar),
    regras: livro.regras.map(trocar),
    limites,
    metas,
  }
}

/**
 * Renomeia ou troca a cor. Se o novo nome já for de outra categoria, as duas viram uma só.
 * "Outros" pode mudar de cor, mas não de nome.
 */
export function editarCategoria(
  livro: Livro,
  grupo: GrupoCategoria,
  atual: string,
  nova: Categoria,
): Livro | ErroCategoria {
  const nome = nova.nome.trim()
  if (!nome) return 'nome-vazio'
  if (atual === OUTROS && nome !== OUTROS) return 'protegida'
  const lista = livro.categorias[grupo]
  const existente = lista.find((c) => c.nome !== atual && c.nome.toLowerCase() === nome.toLowerCase())

  if (existente) {
    const movido = moverCategoria(livro, grupo, atual, existente.nome)
    return { ...movido, categorias: { ...livro.categorias, [grupo]: lista.filter((c) => c.nome !== atual) } }
  }
  const movido = nome === atual ? livro : moverCategoria(livro, grupo, atual, nome)
  return {
    ...movido,
    categorias: {
      ...livro.categorias,
      [grupo]: lista.map((c) => (c.nome === atual ? { nome, cor: nova.cor } : c)),
    },
  }
}

/** Apaga a categoria; o que a usava passa para "Outros". */
export function excluirCategoria(livro: Livro, grupo: GrupoCategoria, nome: string): Livro | ErroCategoria {
  if (nome === OUTROS) return 'protegida'
  const movido = moverCategoria(livro, grupo, nome, OUTROS)
  return {
    ...movido,
    categorias: { ...livro.categorias, [grupo]: livro.categorias[grupo].filter((c) => c.nome !== nome) },
  }
}

/** Quantos lançamentos usam cada categoria do grupo. */
export function usoDasCategorias(livro: Livro, grupo: GrupoCategoria): Map<string, number> {
  const uso = new Map<string, number>()
  for (const { tipo, categoria } of livro.lancamentos) {
    if (grupoDoTipo(tipo) === grupo) uso.set(categoria, (uso.get(categoria) ?? 0) + 1)
  }
  return uso
}

/** Troca todos os limites. Valores zerados são removidos. */
export function definirLimites(livro: Livro, limites: Record<string, number>): Livro {
  return { ...livro, limites: Object.fromEntries(Object.entries(limites).filter(([, v]) => v > 0)) }
}

/** Guarda ou atualiza regras: a mais nova para a mesma chave vence. */
export function aprenderRegras(livro: Livro, novas: RegraCategoria[]): Livro {
  if (novas.length === 0) return livro
  const porChave = new Map(livro.regras.map((r) => [r.chave, r]))
  for (const regra of novas) porChave.set(regra.chave, regra)
  return { ...livro, regras: [...porChave.values()].sort((a, b) => a.chave.localeCompare(b.chave)) }
}

export const esquecerRegra = (livro: Livro, chave: string): Livro => ({
  ...livro,
  regras: livro.regras.filter((r) => r.chave !== chave),
})

export function salvarMeta(livro: Livro, meta: Meta): Livro {
  const existe = livro.metas.some((m) => m.id === meta.id)
  return {
    ...livro,
    metas: existe ? livro.metas.map((m) => (m.id === meta.id ? meta : m)) : [...livro.metas, meta],
  }
}

export const excluirMeta = (livro: Livro, id: string): Livro => ({
  ...livro,
  metas: livro.metas.filter((m) => m.id !== id),
})
