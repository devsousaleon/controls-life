import { diaValido } from '../../../compartilhado/funcionalidades/tempo'
import { ehObjeto } from '../../../compartilhado/funcionalidades/tipos'
import {
  TIPOS,
  type Lancamento,
  type LancamentoFixo,
  type LimiteCategoria,
  type Livro,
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

/** Saves antigos não têm categorias próprias nem limites. */
function lerCategorias(v: unknown): Livro['categorias'] | null {
  if (v !== undefined && !ehObjeto(v)) return null
  const listas = TIPOS.map((tipo) => [tipo, v?.[tipo] ?? []] as const)
  if (!listas.every(([, lista]) => Array.isArray(lista) && lista.every(ehTexto))) return null
  return Object.fromEntries(listas) as Livro['categorias']
}

function lerLimites(v: unknown): LimiteCategoria[] | null {
  if (v === undefined) return []
  if (!Array.isArray(v)) return null
  const limites = v.map((item) =>
    ehObjeto(item) && ehTexto(item.categoria) && ehInteiro(item.valor) && item.valor > 0
      ? { categoria: item.categoria, valor: item.valor }
      : null,
  )
  return limites.every((l) => l !== null) ? limites : null
}

/** Confere os dados lidos do armazenamento. Devolve null se algum registro estiver corrompido. */
export function validarDados(valor: unknown): Livro | null {
  if (!ehObjeto(valor) || !ehObjeto(valor.inicial)) return null
  if (!Array.isArray(valor.lancamentos) || !Array.isArray(valor.fixos)) return null
  const { caixa, investido } = valor.inicial
  if (!ehInteiro(caixa) || !ehInteiro(investido)) return null

  const lancamentos = valor.lancamentos.map(lerLancamento)
  const fixos = valor.fixos.map(lerFixo)
  if (!lancamentos.every((l) => l !== null) || !fixos.every((f) => f !== null)) return null
  const categorias = lerCategorias(valor.categorias)
  const limites = lerLimites(valor.limites)
  if (!categorias || !limites) return null
  return { inicial: { caixa, investido }, lancamentos, fixos, categorias, limites }
}
