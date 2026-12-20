import { somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { chaveDoEstabelecimento, diasNoMes } from './analise'
import { dataNoMes } from './livro'
import { gastosPorCategoria, lancamentosDe, saldosAtuais } from './resumo'
import type { Lancamento, Livro, Meta } from './tipos'

// ---------------------------------------------------------------- Limites

export type SituacaoLimite = 'ok' | 'perto' | 'passou'

export interface LinhaLimite {
  categoria: string
  limite: number
  gasto: number
  /** Negativo quando passou do limite. */
  restante: number
  situacao: SituacaoLimite
}

export interface ResumoLimites {
  linhas: LinhaLimite[]
  limite: number
  gasto: number
  restante: number
  /** Quanto dá para gastar por dia até o fim do mês; null fora do mês atual. */
  porDia: number | null
  /** Dias que faltam, contando hoje; null fora do mês atual. */
  diasRestantes: number | null
}

/** A partir de quanto do limite a categoria fica "perto". */
export const PERTO_DO_LIMITE = 0.8

const situacao = (gasto: number, limite: number): SituacaoLimite =>
  gasto > limite ? 'passou' : gasto >= limite * PERTO_DO_LIMITE ? 'perto' : 'ok'

/**
 * Compara os gastos do mês com os limites. Só entram categorias com limite; o total também.
 * Devolve null se nenhum limite foi definido.
 */
export function resumoDosLimites(
  limites: Record<string, number>,
  lancamentosDoMes: Lancamento[],
  mes: string,
  hoje: string,
): ResumoLimites | null {
  const categorias = Object.keys(limites)
  if (categorias.length === 0) return null
  const gastos = new Map(gastosPorCategoria(lancamentosDoMes).map((c) => [c.nome, c.valor]))
  const linhas = categorias
    .map((categoria) => {
      const limite = limites[categoria]!
      const gasto = gastos.get(categoria) ?? 0
      return { categoria, limite, gasto, restante: limite - gasto, situacao: situacao(gasto, limite) }
    })
    // Primeiro quem passou, depois quem está perto; dentro de cada grupo, quem usou mais.
    .sort((a, b) => b.gasto / b.limite - a.gasto / a.limite)

  const limite = linhas.reduce((soma, l) => soma + l.limite, 0)
  const gasto = linhas.reduce((soma, l) => soma + l.gasto, 0)
  const restante = limite - gasto
  const noMesAtual = hoje.startsWith(`${mes}-`)
  const diasRestantes = noMesAtual ? diasNoMes(mes) - Number(hoje.slice(8)) + 1 : null
  const porDia = diasRestantes ? Math.max(0, Math.floor(restante / diasRestantes)) : null
  return { linhas, limite, gasto, restante, porDia, diasRestantes }
}

/** Sugestão de limite: a média gasta na categoria nos 3 meses anteriores, arredondada para cima em R$ 10. */
export function sugestaoDeLimite(todos: Lancamento[], mes: string, categoria: string): number | null {
  const meses = [1, 2, 3]
    .map((i) => lancamentosDe(todos, somarMeses(mes, -i)))
    .filter((doMes) => doMes.length > 0)
  if (meses.length === 0) return null
  const total = meses.reduce(
    (soma, doMes) => soma + (gastosPorCategoria(doMes).find((c) => c.nome === categoria)?.valor ?? 0),
    0,
  )
  const media = total / meses.length
  return media > 0 ? Math.ceil(media / 1000) * 1000 : null
}

// ---------------------------------------------------------------- Contas que se repetem

/** Quanto o valor pode variar de um mês para o outro para ainda ser "a mesma conta". */
const VARIACAO_ACEITA = 0.15

/**
 * Gastos que aparecem uma única vez por mês, com valor parecido, no mês e nos dois anteriores:
 * assinaturas e contas que vieram pela importação, sem estarem marcadas como "Todo mês".
 * Devolve as chaves de `chaveDoEstabelecimento`.
 */
export function gastosRepetidos(todos: Lancamento[], mes: string): Set<string> {
  const porMes = [0, 1, 2].map((i) => {
    const contagem = new Map<string, number[]>()
    for (const l of lancamentosDe(todos, somarMeses(mes, -i))) {
      if (l.tipo !== 'gasto' || l.fixoId) continue
      const chave = chaveDoEstabelecimento(l.nome)
      contagem.set(chave, [...(contagem.get(chave) ?? []), l.valor])
    }
    return contagem
  })
  const repetidos = new Set<string>()
  for (const [chave, valores] of porMes[0]!) {
    if (valores.length !== 1) continue
    const todos = porMes.map((m) => m.get(chave))
    if (!todos.every((v) => v?.length === 1)) continue
    const lista = todos.map((v) => v![0]!)
    const menor = Math.min(...lista)
    if (menor > 0 && Math.max(...lista) / menor - 1 <= VARIACAO_ACEITA) repetidos.add(chave)
  }
  return repetidos
}

export interface PartesDosGastos {
  /** Marcados como "Todo mês". */
  fixos: number
  /** Repetidos todo mês sem estarem marcados, como assinaturas importadas. */
  repetidos: number
  variaveis: number
}

/** Divide os gastos do mês em fixos, repetidos e variáveis. */
export function partesDosGastos(todos: Lancamento[], mes: string): PartesDosGastos {
  const repetidos = gastosRepetidos(todos, mes)
  const partes = { fixos: 0, repetidos: 0, variaveis: 0 }
  for (const l of lancamentosDe(todos, mes)) {
    if (l.tipo !== 'gasto') continue
    if (l.fixoId) partes.fixos += l.valor
    else if (repetidos.has(chaveDoEstabelecimento(l.nome))) partes.repetidos += l.valor
    else partes.variaveis += l.valor
  }
  return partes
}

// ---------------------------------------------------------------- Previsão do fim do mês

export interface Previsao {
  caixaHoje: number
  /** Ganhos "Todo mês" que ainda vão cair neste mês. */
  aReceber: number
  /** Gastos e investimentos "Todo mês" que ainda vão cair neste mês. */
  aPagar: number
  /** Gastos variáveis esperados até o fim do mês, pelo ritmo do mês ou pelos limites. */
  variaveisEsperados: number
  /** Como `variaveisEsperados` foi calculado. */
  base: 'ritmo' | 'limites' | 'nenhuma'
  caixaPrevisto: number
  /** "AAAA-MM-DD" do último dia do mês. */
  fim: string
}

/**
 * Quanto deve haver em caixa no último dia do mês atual. Soma os fixos que ainda vão cair e
 * estima os gastos variáveis dos dias que faltam: pelo que resta dos limites, se houver,
 * ou pelo ritmo de gastos variáveis do mês até hoje.
 */
export function previsaoDoMes(livro: Livro, hoje: string): Previsao {
  const mes = hoje.slice(0, 7)
  const fim = `${mes}-${String(diasNoMes(mes)).padStart(2, '0')}`
  const caixaHoje = saldosAtuais(livro).caixa

  let aReceber = 0
  let aPagar = 0
  for (const fixo of livro.fixos) {
    if (fixo.ultimoMes >= mes || dataNoMes(mes, fixo.dia) <= hoje) continue
    if (fixo.tipo === 'ganho' || fixo.tipo === 'resgate') aReceber += fixo.valor
    else aPagar += fixo.valor
  }

  const doMes = lancamentosDe(livro.lancamentos, mes)
  const diaDeHoje = Number(hoje.slice(8))
  const diasRestantes = diasNoMes(mes) - diaDeHoje
  const limites = resumoDosLimites(livro.limites, doMes, mes, hoje)
  let variaveisEsperados = 0
  let base: Previsao['base'] = 'nenhuma'
  if (limites) {
    variaveisEsperados = Math.max(0, limites.restante)
    base = 'limites'
  } else {
    const repetidos = gastosRepetidos(livro.lancamentos, mes)
    const variaveis = doMes
      .filter((l) => l.tipo === 'gasto' && !l.fixoId && !repetidos.has(chaveDoEstabelecimento(l.nome)))
      .reduce((soma, l) => soma + l.valor, 0)
    if (variaveis > 0) {
      variaveisEsperados = Math.round((variaveis / diaDeHoje) * diasRestantes)
      base = 'ritmo'
    }
  }

  return {
    caixaHoje,
    aReceber,
    aPagar,
    variaveisEsperados,
    base,
    caixaPrevisto: caixaHoje + aReceber - aPagar - variaveisEsperados,
    fim,
  }
}

// ---------------------------------------------------------------- Compras parceladas

/** "Parcela 3/10", "Parcela 3 de 10" ou "3/10" no fim do nome. */
const PARCELA = /(parcela\s*)?(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\s*$/i

export interface Parcelamento {
  /** Nome sem a parte da parcela. */
  nome: string
  valorDaParcela: number
  /** Última parcela registrada até o mês consultado. */
  parcelaAtual: number
  totalDeParcelas: number
  /** Quanto ainda falta pagar depois da parcela atual. */
  falta: number
  /** Mês da última parcela, "AAAA-MM". */
  terminaEm: string
}

/** Lê "Loja X - Parcela 3/10": devolve o nome sem a parcela, a parcela e o total. */
export function lerParcela(nome: string): { nome: string; atual: number; total: number } | null {
  const texto = nome.trim()
  const partes = PARCELA.exec(texto)
  if (!partes) return null
  const atual = Number(partes[2])
  const total = Number(partes[3])
  // "1/1" não é parcelamento. Sem a palavra "parcela", só aceita totais comuns de parcelamento.
  if (total < 2 || atual < 1 || atual > total || (!partes[1] && total > 24)) return null
  const limpo = texto.slice(0, partes.index).replace(/[\s\-–·,]+$/, '')
  return { nome: limpo || texto, atual, total }
}

/**
 * Parcelamentos que ainda têm parcelas a pagar depois de `mes`. Junta as parcelas da mesma
 * compra pelo lugar, o valor da parcela e o total, e usa a mais recente registrada até o mês.
 */
export function parcelamentosEmAberto(todos: Lancamento[], mes: string): Parcelamento[] {
  const fim = `${mes}-99`
  const compras = new Map<string, { nome: string; valor: number; atual: number; total: number; data: string }>()
  for (const l of todos) {
    if (l.tipo !== 'gasto' || l.data > fim) continue
    const parcela = lerParcela(l.nome) ?? lerParcela(l.observacao)
    if (!parcela) continue
    const chave = `${chaveDoEstabelecimento(parcela.nome)}|${l.valor}|${parcela.total}`
    const atual = compras.get(chave)
    if (!atual || parcela.atual > atual.atual) {
      compras.set(chave, { nome: parcela.nome, valor: l.valor, atual: parcela.atual, total: parcela.total, data: l.data })
    }
  }
  return [...compras.values()]
    .map(({ nome, valor, atual, total, data }) => ({
      nome,
      valorDaParcela: valor,
      parcelaAtual: atual,
      totalDeParcelas: total,
      falta: (total - atual) * valor,
      terminaEm: somarMeses(data.slice(0, 7), total - atual),
    }))
    // Uma compra cuja última parcela já devia ter passado não está mais em aberto.
    .filter((p) => p.falta > 0 && p.terminaEm > mes)
    .sort((a, b) => a.terminaEm.localeCompare(b.terminaEm) || b.falta - a.falta)
}

/** Quanto das parcelas cai em cada um dos próximos meses. */
export function parcelasPorMes(parcelamentos: Parcelamento[], mes: string, quantos = 6): { mes: string; valor: number }[] {
  return Array.from({ length: quantos }, (_, i) => {
    const alvo = somarMeses(mes, i + 1)
    return {
      mes: alvo,
      valor: parcelamentos.filter((p) => p.terminaEm >= alvo).reduce((soma, p) => soma + p.valorDaParcela, 0),
    }
  })
}

// ---------------------------------------------------------------- Metas

export interface ProgressoMeta {
  guardado: number
  falta: number
  /** De 0 a 100. */
  porcentagem: number
  /** Meses até o prazo, contando o atual; 0 se o prazo já passou. */
  mesesRestantes: number
  /** Quanto guardar por mês para chegar no prazo; null se já alcançou ou o prazo passou. */
  porMes: number | null
  alcancada: boolean
  /** O prazo passou sem alcançar. */
  atrasada: boolean
}

/** Mede a meta pelos investimentos e resgates na categoria dela desde que foi criada. */
export function progressoDaMeta(meta: Meta, lancamentos: Lancamento[], hoje: string): ProgressoMeta {
  const liquido = lancamentos
    .filter((l) => l.categoria === meta.categoria && l.data >= meta.criadaEm && l.data <= hoje)
    .reduce((soma, l) => soma + (l.tipo === 'investimento' ? l.valor : l.tipo === 'resgate' ? -l.valor : 0), 0)
  const guardado = Math.max(0, meta.guardadoAntes + liquido)
  const falta = Math.max(0, meta.alvo - guardado)
  const mesAtual = hoje.slice(0, 7)
  const [anoP = 0, mesP = 0] = meta.prazo.split('-').map(Number)
  const [anoH = 0, mesH = 0] = mesAtual.split('-').map(Number)
  const mesesRestantes = Math.max(0, (anoP - anoH) * 12 + (mesP - mesH) + 1)
  const alcancada = falta === 0
  return {
    guardado,
    falta,
    porcentagem: Math.min(100, Math.round((guardado / meta.alvo) * 100)),
    mesesRestantes,
    porMes: !alcancada && mesesRestantes > 0 ? Math.ceil(falta / mesesRestantes) : null,
    alcancada,
    atrasada: !alcancada && mesesRestantes === 0,
  }
}
