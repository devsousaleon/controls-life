import { diaValido } from '../../../compartilhado/funcionalidades/tempo'
import { ehObjeto } from '../../../compartilhado/funcionalidades/tipos'
import {
  DADOS_INICIAIS,
  GRUPOS,
  OUTROS,
  TIPOS,
  type Categoria,
  type Categorias,
  type Conferencia,
  type Lancamento,
  type LancamentoFixo,
  type Livro,
  type Meta,
  type RegraCategoria,
  type Saldos,
  type TipoLancamento,
} from '../dominio/tipos'

const ehTexto = (v: unknown): v is string => typeof v === 'string'
const ehInteiro = (v: unknown): v is number => Number.isSafeInteger(v)
const ehTipo = (v: unknown): v is TipoLancamento => TIPOS.some((tipo) => tipo === v)

function lerComuns(v: Record<string, unknown>) {
  const { id, tipo, nome, valor, categoria, observacao } = v
  if (!ehTexto(id) || !ehTipo(tipo) || !ehTexto(nome) || !ehTexto(categoria)) return null
  if (!ehInteiro(valor) || valor <= 0) return null
  return { id, tipo, nome, valor, categoria, observacao: ehTexto(observacao) ? observacao : '' }
}

function lerLancamento(v: unknown): Lancamento | null {
  if (!ehObjeto(v)) return null
  const comuns = lerComuns(v)
  if (!comuns || !ehTexto(v.data) || !diaValido(v.data)) return null
  return { ...comuns, data: v.data, fixoId: ehTexto(v.fixoId) ? v.fixoId : null }
}

function lerFixo(v: unknown): LancamentoFixo | null {
  if (!ehObjeto(v)) return null
  const comuns = lerComuns(v)
  const { dia, ultimoMes } = v
  if (!comuns || !ehInteiro(dia) || dia < 1 || dia > 31) return null
  if (!ehTexto(ultimoMes) || !diaValido(`${ultimoMes}-01`)) return null
  return { ...comuns, dia, ultimoMes }
}

const ehCor = (v: unknown): v is string => ehTexto(v) && /^#[0-9a-f]{6}$/i.test(v)

function lerSaldos(v: unknown): Saldos | null {
  if (!ehObjeto(v) || !ehInteiro(v.caixa) || !ehInteiro(v.investido)) return null
  return { caixa: v.caixa, investido: v.investido }
}

function lerCategorias(v: unknown): Categorias | null {
  if (!ehObjeto(v)) return null
  const categorias = {} as Categorias
  for (const grupo of GRUPOS) {
    const lista = v[grupo]
    if (!Array.isArray(lista)) return null
    const lidas: Categoria[] = []
    for (const c of lista) {
      if (!ehObjeto(c) || !ehTexto(c.nome) || !c.nome.trim() || !ehCor(c.cor)) return null
      lidas.push({ nome: c.nome, cor: c.cor })
    }
    // "Outros" sempre existe: é para onde vai o que não tem categoria melhor.
    if (!lidas.some((c) => c.nome === OUTROS)) lidas.push({ nome: OUTROS, cor: '#8a8f98' })
    categorias[grupo] = lidas
  }
  return categorias
}

function lerLimites(v: unknown): Record<string, number> | null {
  if (!ehObjeto(v)) return null
  const limites: Record<string, number> = {}
  for (const [categoria, valor] of Object.entries(v)) {
    if (!ehInteiro(valor) || valor <= 0) return null
    limites[categoria] = valor
  }
  return limites
}

function lerRegra(v: unknown): RegraCategoria | null {
  if (!ehObjeto(v) || !ehTexto(v.chave) || !ehTipo(v.tipo) || !ehTexto(v.categoria)) return null
  return { chave: v.chave, tipo: v.tipo, categoria: v.categoria }
}

function lerMeta(v: unknown): Meta | null {
  if (!ehObjeto(v)) return null
  const { id, nome, alvo, prazo, categoria, guardadoAntes, criadaEm } = v
  if (!ehTexto(id) || !ehTexto(nome) || !ehTexto(categoria)) return null
  if (!ehInteiro(alvo) || alvo <= 0 || !ehInteiro(guardadoAntes) || guardadoAntes < 0) return null
  if (!ehTexto(prazo) || !diaValido(`${prazo}-01`) || !ehTexto(criadaEm) || !diaValido(criadaEm)) return null
  return { id, nome, alvo, prazo, categoria, guardadoAntes, criadaEm }
}

function lerConferencia(v: unknown): Conferencia | null {
  if (!ehObjeto(v) || !ehTexto(v.data) || !diaValido(v.data)) return null
  const informado = lerSaldos(v.informado)
  const calculado = lerSaldos(v.calculado)
  return informado && calculado ? { data: v.data, informado, calculado } : null
}

/** Lê uma lista opcional: ausente vira vazia; um item inválido invalida tudo. */
function lerLista<T>(v: unknown, ler: (item: unknown) => T | null): T[] | null {
  if (v === undefined) return []
  if (!Array.isArray(v)) return null
  const itens = v.map(ler)
  return itens.every((i) => i !== null) ? (itens as T[]) : null
}

/**
 * Confere os dados lidos do armazenamento. Devolve null se algum registro estiver corrompido.
 * Campos criados depois da primeira versão podem faltar: recebem o valor inicial.
 */
export function validarDados(valor: unknown): Livro | null {
  if (!ehObjeto(valor)) return null
  const inicial = lerSaldos(valor.inicial)
  if (!inicial || !Array.isArray(valor.lancamentos) || !Array.isArray(valor.fixos)) return null

  const lancamentos = valor.lancamentos.map(lerLancamento)
  const fixos = valor.fixos.map(lerFixo)
  if (!lancamentos.every((l) => l !== null) || !fixos.every((f) => f !== null)) return null

  const categorias = valor.categorias === undefined ? DADOS_INICIAIS.categorias : lerCategorias(valor.categorias)
  const limites = valor.limites === undefined ? {} : lerLimites(valor.limites)
  const regras = lerLista(valor.regras, lerRegra)
  const metas = lerLista(valor.metas, lerMeta)
  const conferencias = lerLista(valor.conferencias, lerConferencia)
  if (!categorias || !limites || !regras || !metas || !conferencias) return null

  return { inicial, lancamentos, fixos, categorias, limites, regras, metas, conferencias }
}
