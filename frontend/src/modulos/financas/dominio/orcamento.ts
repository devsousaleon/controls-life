import { somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { chaveDoEstabelecimento, diasNoMes, gastosAcumulados } from './analise'
import { resumoDosLimites, sugestaoDeLimite, type LinhaLimite, type ResumoLimites } from './planejamento'
import { aindaVaoCair, chavesDetectadas, recorrenciasDoMes } from './recorrencias'
import { gastosPorCategoria, lancamentosDe } from './resumo'
import type { Livro } from './tipos'

export interface LinhaOrcamento extends LinhaLimite {
  /** Contas que se repetem e ainda vão cair no mês, nesta categoria. */
  aCair: number
  /** Como o mês deve fechar na categoria; null fora do mês atual. */
  projecao: number | null
  /** Quanto dá para gastar por dia, contando hoje, sem passar do limite; null fora do mês atual. */
  porDia: number | null
}

export interface Orcamento extends Omit<ResumoLimites, 'linhas'> {
  linhas: LinhaOrcamento[]
  /** Soma das projeções; null fora do mês atual. */
  projecao: number | null
  /** Quanto do mês já passou, de 0 a 1. */
  fracaoDoMes: number
  /** Gastos nas categorias com limite, somados dia a dia. */
  acumulado: number[]
  /** Dia de hoje no mês consultado; o último dia em meses passados. */
  diaDeHoje: number
}

/**
 * Os limites do mês com a projeção de cada categoria. A projeção soma o que já foi gasto,
 * as contas que se repetem e ainda vão cair, e os gastos variáveis no ritmo do mês até hoje.
 * Devolve null se nenhum limite foi definido.
 */
export function orcamentoDoMes(livro: Livro, mes: string, hoje: string): Orcamento | null {
  const doMes = lancamentosDe(livro.lancamentos, mes)
  const resumo = resumoDosLimites(livro.limites, doMes, mes, hoje)
  if (!resumo) return null

  const dias = diasNoMes(mes)
  const noMesAtual = hoje.startsWith(`${mes}-`)
  const diaDeHoje = noMesAtual ? Number(hoje.slice(8)) : hoje > mes ? dias : 0
  const diasQueFaltam = dias - diaDeHoje

  const { recorrencias } = recorrenciasDoMes(livro, mes)
  const detectadas = chavesDetectadas(recorrencias)
  const pendentes = aindaVaoCair(recorrencias)
  const variaveis = new Map(
    gastosPorCategoria(
      doMes.filter((l) => !l.fixoId && !detectadas.has(chaveDoEstabelecimento(l.nome))),
    ).map((c) => [c.nome, c.valor]),
  )

  const linhas = resumo.linhas.map((linha): LinhaOrcamento => {
    if (!noMesAtual) return { ...linha, aCair: 0, projecao: null, porDia: null }
    const aCair = pendentes.filter((r) => r.categoria === linha.categoria).reduce((soma, r) => soma + r.valor, 0)
    const ritmo = ((variaveis.get(linha.categoria) ?? 0) / diaDeHoje) * diasQueFaltam
    return {
      ...linha,
      aCair,
      projecao: Math.round(linha.gasto + aCair + ritmo),
      porDia: Math.max(0, Math.floor((linha.limite - linha.gasto - aCair) / (diasQueFaltam + 1))),
    }
  })

  const categorias = new Set(linhas.map((l) => l.categoria))
  return {
    ...resumo,
    linhas,
    projecao: noMesAtual ? linhas.reduce((soma, l) => soma + (l.projecao ?? 0), 0) : null,
    fracaoDoMes: diaDeHoje / dias,
    acumulado: gastosAcumulados(doMes.filter((l) => categorias.has(l.categoria)), mes),
    diaDeHoje,
  }
}

export interface SugestaoDeLimite {
  categoria: string
  atual: number
  sugerido: number
  motivo: 'subir' | 'baixar'
  /** Meses em que passou do limite (para subir) ou usou pouco dele (para baixar). */
  vezes: number
  /** Meses com registro olhados. */
  meses: number
}

/** Abaixo de quanto do limite um mês conta como "usou pouco". */
const POUCO_USADO = 0.6

/**
 * Limites que pedem ajuste, pelos 3 meses anteriores com registro: sobe quem passou do limite
 * em 2 ou mais deles, baixa quem usou menos de 60% em todos. Sugere a média, como `sugestaoDeLimite`.
 */
export function sugestoesDeLimite(livro: Livro, mes: string): SugestaoDeLimite[] {
  const anteriores = [1, 2, 3]
    .map((i) => lancamentosDe(livro.lancamentos, somarMeses(mes, -i)))
    .filter((doMes) => doMes.length > 0)
    .map((doMes) => new Map(gastosPorCategoria(doMes).map((c) => [c.nome, c.valor])))
  if (anteriores.length === 0) return []

  const sugestoes: SugestaoDeLimite[] = []
  for (const [categoria, atual] of Object.entries(livro.limites)) {
    const gastos = anteriores.map((m) => m.get(categoria) ?? 0)
    const sugerido = sugestaoDeLimite(livro.lancamentos, mes, categoria)
    if (sugerido === null || sugerido === atual) continue
    const passou = gastos.filter((g) => g > atual).length
    const pouco = gastos.filter((g) => g < atual * POUCO_USADO).length
    if (passou >= 2 && sugerido > atual) {
      sugestoes.push({ categoria, atual, sugerido, motivo: 'subir', vezes: passou, meses: gastos.length })
    } else if (gastos.length === 3 && pouco === 3 && sugerido < atual) {
      sugestoes.push({ categoria, atual, sugerido, motivo: 'baixar', vezes: pouco, meses: gastos.length })
    }
  }
  return sugestoes.sort((a, b) => Number(a.motivo === 'baixar') - Number(b.motivo === 'baixar'))
}

export interface MesDoOrcamento {
  /** "AAAA-MM" */
  mes: string
  gasto: number
  limite: number
}

/** Os meses anteriores com registro, medidos com os limites de hoje. */
export function mesesAnterioresDoOrcamento(livro: Livro, mes: string, quantos = 3): MesDoOrcamento[] {
  const limite = Object.values(livro.limites).reduce((soma, v) => soma + v, 0)
  if (limite === 0) return []
  const resultado: MesDoOrcamento[] = []
  for (let i = 1; i <= 12 && resultado.length < quantos; i++) {
    const alvo = somarMeses(mes, -i)
    const doMes = lancamentosDe(livro.lancamentos, alvo)
    if (doMes.length === 0) continue
    const gasto = gastosPorCategoria(doMes)
      .filter((c) => c.nome in livro.limites)
      .reduce((soma, c) => soma + c.valor, 0)
    resultado.push({ mes: alvo, gasto, limite })
  }
  return resultado
}
