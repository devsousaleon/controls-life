import { somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { chaveDoEstabelecimento } from './analise'
import type { Lancamento, Livro } from './tipos'

/** Quantos meses, terminando no mês consultado, entram na busca e no histórico. */
export const MESES_DE_HISTORICO = 6

/** Meses seguidos com uma cobrança só para um gasto contar como recorrente. */
const MESES_SEGUIDOS = 3

/** Quanto o valor pode mudar de um mês para o seguinte para ainda ser "a mesma conta". */
const VARIACAO_ACEITA = 0.15

export interface Aumento {
  de: number
  para: number
  /** Mês da primeira cobrança com o valor novo, "AAAA-MM". */
  desde: string
}

export interface Recorrencia {
  /** "fixo:<id>" para os "Todo mês"; a chave do estabelecimento para as detectadas. */
  chave: string
  nome: string
  categoria: string
  /** Marcada como "Todo mês" ou encontrada nos lançamentos. */
  origem: 'fixo' | 'detectada'
  /** Dia do mês em que costuma cair. */
  dia: number
  /** Valor mais recente. */
  valor: number
  /** Valor em cada um dos últimos meses, do mais antigo ao consultado; null onde não houve cobrança. */
  historico: (number | null)[]
  aumento: Aumento | null
  /** Já caiu no mês consultado. */
  cobradaNoMes: boolean
}

/** Gasto que se repetia e deixou de aparecer. */
export interface Parada {
  chave: string
  nome: string
  valor: number
  /** "AAAA-MM-DD" da última cobrança. */
  ultimaCobranca: string
}

export interface ResumoRecorrencias {
  /** Do maior valor para o menor. */
  recorrencias: Recorrencia[]
  paradas: Parada[]
  /** Soma das recorrências por mês. */
  porMes: number
}

const mesesDaJanela = (mes: string) =>
  Array.from({ length: MESES_DE_HISTORICO }, (_, i) => somarMeses(mes, i - MESES_DE_HISTORICO + 1))

const parecidos = (anterior: number, atual: number) =>
  Math.abs(atual - anterior) / Math.max(anterior, 1) <= VARIACAO_ACEITA

/** Menor aumento que vale apontar. */
const AUMENTO_MINIMO = 0.02

/**
 * Um preço que era sempre o mesmo e passou a ser outro, maior, e ficou nele: o reajuste de uma
 * assinatura. Contas que variam todo mês, como a de luz, não têm "aumento".
 */
function ultimoAumento(historico: (number | null)[], meses: string[]): Aumento | null {
  const cobrados = historico.flatMap((valor, i) => (valor === null ? [] : [{ valor, mes: meses[i]! }]))
  const valores = [...new Set(cobrados.map((c) => c.valor))]
  if (valores.length !== 2) return null
  const de = cobrados[0]!.valor
  const para = cobrados.at(-1)!.valor
  const desde = cobrados.findIndex((c) => c.valor === para)
  // Antes da mudança só o preço antigo; depois, só o novo.
  if (cobrados.slice(desde).some((c) => c.valor !== para) || para < de * (1 + AUMENTO_MINIMO)) return null
  return { de, para, desde: cobrados[desde]!.mes }
}

const diaDe = (data: string) => Number(data.slice(8))

/**
 * Gastos que se repetem todo mês: os marcados como "Todo mês" e os encontrados nos lançamentos,
 * que aparecem uma vez por mês, com valor parecido, em pelo menos 3 meses seguidos.
 * Uma detectada que não caiu no mês nem no anterior entra em `paradas`.
 */
export function recorrenciasDoMes(livro: Livro, mes: string): ResumoRecorrencias {
  const meses = mesesDaJanela(mes)
  const indice = new Map(meses.map((m, i) => [m, i]))
  const doFixo = new Map<string, Lancamento[]>()
  // Por estabelecimento, os lançamentos de cada mês da janela.
  const soltos = new Map<string, Lancamento[][]>()

  for (const l of livro.lancamentos) {
    const i = indice.get(l.data.slice(0, 7))
    if (i === undefined || l.tipo !== 'gasto') continue
    if (l.fixoId) {
      doFixo.set(l.fixoId, [...(doFixo.get(l.fixoId) ?? []), l])
      continue
    }
    const chave = chaveDoEstabelecimento(l.nome)
    const porMes = soltos.get(chave) ?? meses.map(() => [])
    porMes[i]!.push(l)
    soltos.set(chave, porMes)
  }

  const recorrencias: Recorrencia[] = []
  for (const fixo of livro.fixos) {
    if (fixo.tipo !== 'gasto') continue
    const lancados = doFixo.get(fixo.id) ?? []
    const historico = meses.map((m) => {
      const doMes = lancados.filter((l) => l.data.startsWith(`${m}-`))
      return doMes.length ? doMes.reduce((soma, l) => soma + l.valor, 0) : null
    })
    recorrencias.push({
      chave: `fixo:${fixo.id}`,
      nome: fixo.nome,
      categoria: fixo.categoria,
      origem: 'fixo',
      dia: fixo.dia,
      valor: fixo.valor,
      historico,
      aumento: ultimoAumento(historico, meses),
      cobradaNoMes: historico.at(-1) !== null,
    })
  }

  const paradas: Parada[] = []
  for (const [chave, porMes] of soltos) {
    // A sequência mais recente de meses com uma cobrança só e valores parecidos.
    let fim = porMes.length - 1
    while (fim >= 0 && porMes[fim]!.length !== 1) fim--
    if (fim < 0) continue
    let inicio = fim
    while (
      inicio > 0 &&
      porMes[inicio - 1]!.length === 1 &&
      parecidos(porMes[inicio - 1]![0]!.valor, porMes[inicio]![0]!.valor)
    ) {
      inicio--
    }
    if (fim - inicio + 1 < MESES_SEGUIDOS) continue

    const ultimo = porMes[fim]![0]!
    // Sem cobrança no mês nem no anterior: parou.
    if (fim < porMes.length - 2) {
      paradas.push({ chave, nome: ultimo.nome, valor: ultimo.valor, ultimaCobranca: ultimo.data })
      continue
    }
    const historico = porMes.map((doMes, i) => (i >= inicio && i <= fim ? doMes[0]!.valor : null))
    recorrencias.push({
      chave,
      nome: ultimo.nome,
      categoria: ultimo.categoria,
      origem: 'detectada',
      dia: diaDe(ultimo.data),
      valor: ultimo.valor,
      historico,
      aumento: ultimoAumento(historico, meses),
      cobradaNoMes: fim === porMes.length - 1,
    })
  }

  recorrencias.sort((a, b) => b.valor - a.valor)
  paradas.sort((a, b) => b.ultimaCobranca.localeCompare(a.ultimaCobranca))
  return { recorrencias, paradas, porMes: recorrencias.reduce((soma, r) => soma + r.valor, 0) }
}

/** Recorrências que ainda não caíram no mês, pela ordem do dia. */
export const aindaVaoCair = (recorrencias: Recorrencia[]) =>
  recorrencias.filter((r) => !r.cobradaNoMes).sort((a, b) => a.dia - b.dia || b.valor - a.valor)

/** Chaves de estabelecimento das recorrências detectadas, para separá-las dos gastos variáveis. */
export const chavesDetectadas = (recorrencias: Recorrencia[]) =>
  new Set(recorrencias.filter((r) => r.origem === 'detectada').map((r) => r.chave))
