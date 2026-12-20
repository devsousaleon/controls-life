import { somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { normalizar } from './importacao/tipos'
import {
  gastosPorCategoria,
  lancamentosDe,
  resumir,
  saldosAtuais,
  type ResumoMes,
  type ResumoPeriodo,
} from './resumo'
import type { Lancamento, Livro, Saldos } from './tipos'

/** Quanto um valor mudou em relação a outro, em %. Sem base de comparação, devolve null. */
export function variacaoPercentual(atual: number, anterior: number): number | null {
  if (anterior === 0) return null
  return Math.round(((atual - anterior) / Math.abs(anterior)) * 100)
}

/** Parte do que entrou que sobrou no caixa ou foi investida, em %. Sem ganhos, devolve null. */
export function taxaDePoupanca({ ganhos, gastos }: ResumoPeriodo): number | null {
  return ganhos > 0 ? Math.round(((ganhos - gastos) / ganhos) * 100) : null
}

/** Os meses antes de `mes` ("AAAA-MM"), do mais recente ao mais antigo. */
const mesesAnteriores = (mes: string, quantos: number) =>
  Array.from({ length: quantos }, (_, i) => somarMeses(mes, -(i + 1)))

/**
 * Média dos últimos `quantos` meses antes de `mes`, contando só os que têm lançamentos.
 * Sem nenhum mês com registro, devolve null.
 */
export function mediaDosMesesAnteriores(
  lancamentos: Lancamento[],
  mes: string,
  quantos = 6,
): (ResumoPeriodo & { meses: number }) | null {
  const resumos = mesesAnteriores(mes, quantos)
    .map((m) => lancamentosDe(lancamentos, m))
    .filter((doMes) => doMes.length > 0)
    .map(resumir)
  if (resumos.length === 0) return null
  const media = (campo: keyof ResumoPeriodo) =>
    Math.round(resumos.reduce((soma, r) => soma + r[campo], 0) / resumos.length)
  return {
    ganhos: media('ganhos'),
    gastos: media('gastos'),
    investido: media('investido'),
    sobra: media('sobra'),
    meses: resumos.length,
  }
}

export const diasNoMes = (mes: string) => {
  const [ano = 0, numero = 1] = mes.split('-').map(Number)
  return new Date(ano, numero, 0).getDate()
}

/** Gastos somados dia a dia: a posição 0 é o total até o dia 1. */
export function gastosAcumulados(lancamentos: Lancamento[], mes: string): number[] {
  const porDia = new Array<number>(diasNoMes(mes)).fill(0)
  for (const { tipo, data, valor } of lancamentos) {
    if (tipo === 'gasto' && data.startsWith(`${mes}-`)) porDia[Number(data.slice(8)) - 1]! += valor
  }
  let soma = 0
  return porDia.map((valor) => (soma += valor))
}

export function maioresGastos(lancamentos: Lancamento[], quantos = 5): Lancamento[] {
  return lancamentos
    .filter((l) => l.tipo === 'gasto')
    .toSorted((a, b) => b.valor - a.valor || b.data.localeCompare(a.data))
    .slice(0, quantos)
}

/** Intermediários de pagamento que vêm antes do nome da loja na fatura ("IFD*", "MP *"). */
const PREFIXOS = new Set(['ifd', 'mp', 'pg', 'pag', 'pagseguro', 'ec', 'dl', 'pp', 'paypal', 'mercadopago', 'sumup', 'stone', 'cielo'])

/** Chave que junta as várias formas de escrever o mesmo lugar: "IFD*IFOOD 3/4" e "Ifood". */
export function chaveDoEstabelecimento(nome: string): string {
  const depoisDoTipo = nome.includes(':') ? nome.slice(nome.indexOf(':') + 1) : nome
  const palavras = normalizar(depoisDoTipo)
    .replace(/parcela\s*\d+\s*(de|\/)\s*\d+/g, ' ')
    .replace(/[^a-z ]+/g, ' ')
    .split(' ')
    .filter((p) => p.length > 1)
  while (palavras.length > 1 && PREFIXOS.has(palavras[0]!)) palavras.shift()
  return palavras.slice(0, 2).join(' ') || normalizar(nome)
}

export interface Estabelecimento {
  /** De `chaveDoEstabelecimento`, para achar os lançamentos do grupo. */
  chave: string
  nome: string
  valor: number
  vezes: number
}

/** Onde foi gasto mais dinheiro, juntando os lançamentos do mesmo lugar. */
export function ondeMaisGastei(lancamentos: Lancamento[], quantos = 5): Estabelecimento[] {
  const grupos = new Map<string, { valor: number; vezes: number; nomes: Map<string, number> }>()
  for (const { tipo, nome, valor } of lancamentos) {
    if (tipo !== 'gasto') continue
    const chave = chaveDoEstabelecimento(nome)
    const grupo = grupos.get(chave) ?? { valor: 0, vezes: 0, nomes: new Map<string, number>() }
    grupo.valor += valor
    grupo.vezes += 1
    grupo.nomes.set(nome, (grupo.nomes.get(nome) ?? 0) + 1)
    grupos.set(chave, grupo)
  }
  return [...grupos]
    .map(([chave, { valor, vezes, nomes }]) => ({
      chave,
      // O nome mais usado do grupo é o que a pessoa reconhece.
      nome: [...nomes].reduce((a, b) => (b[1] > a[1] ? b : a))[0],
      valor,
      vezes,
    }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, quantos)
}

export interface CategoriaComMedia {
  nome: string
  valor: number
  /** Média da categoria nos meses anteriores com registro; null se não há meses anteriores. */
  media: number | null
}

/** Gastos do mês por categoria, com a média da mesma categoria nos meses anteriores. */
export function categoriasComMedia(todos: Lancamento[], mes: string, quantos = 3): CategoriaComMedia[] {
  const anteriores = mesesAnteriores(mes, quantos)
    .map((m) => lancamentosDe(todos, m))
    .filter((doMes) => doMes.length > 0)
    .map((doMes) => new Map(gastosPorCategoria(doMes).map((c) => [c.nome, c.valor])))
  return gastosPorCategoria(lancamentosDe(todos, mes)).map(({ nome, valor }) => ({
    nome,
    valor,
    media:
      anteriores.length > 0
        ? Math.round(anteriores.reduce((soma, m) => soma + (m.get(nome) ?? 0), 0) / anteriores.length)
        : null,
  }))
}

export interface LinhaDoMapa {
  nome: string
  /** Gasto em cada mês, de janeiro a dezembro. */
  meses: number[]
  total: number
}

/** Gastos por categoria em cada mês do ano, da categoria com mais gastos para a com menos. */
export function gastosPorCategoriaEMes(lancamentos: Lancamento[], ano: string): LinhaDoMapa[] {
  const linhas = new Map<string, number[]>()
  for (const { tipo, categoria, data, valor } of lancamentos) {
    if (tipo !== 'gasto' || !data.startsWith(`${ano}-`)) continue
    const meses = linhas.get(categoria) ?? new Array<number>(12).fill(0)
    meses[Number(data.slice(5, 7)) - 1]! += valor
    linhas.set(categoria, meses)
  }
  return [...linhas]
    .map(([nome, meses]) => ({ nome, meses, total: meses.reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.total - a.total)
}

/**
 * Caixa e investido no fim de cada mês do ano. Meses depois de `ateMes` ("AAAA-MM") ficam null,
 * porque ainda não aconteceram.
 */
export function saldosPorMes(livro: Livro, ano: string, ateMes: string): (Saldos | null)[] {
  return Array.from({ length: 12 }, (_, i) => {
    const mes = `${ano}-${String(i + 1).padStart(2, '0')}`
    if (mes > ateMes) return null
    const fim = `${mes}-99`
    return saldosAtuais({ ...livro, lancamentos: livro.lancamentos.filter((l) => l.data <= fim) })
  })
}

export interface ComparacaoCategoria {
  nome: string
  atual: number
  anterior: number
}

export interface ComparacaoAnos {
  anoAnterior: string
  atual: ResumoPeriodo
  anterior: ResumoPeriodo
  /** Último dia comparado nos dois anos, "MM-DD"; null quando o ano inteiro já passou. */
  ate: string | null
  temAnterior: boolean
  categorias: ComparacaoCategoria[]
}

/**
 * Compara um ano com o anterior. Se o ano ainda está em andamento, os dois são cortados no
 * mesmo dia do calendário, para comparar períodos iguais.
 */
export function compararAnos(todos: Lancamento[], ano: string, hoje: string): ComparacaoAnos {
  const anoAnterior = String(Number(ano) - 1)
  const ate = hoje.startsWith(`${ano}-`) && hoje.slice(5) !== '12-31' ? hoje.slice(5) : null
  const limite = (a: string) => `${a}-${ate ?? '12-31'}`
  const doAno = (a: string) => lancamentosDe(todos, a).filter((l) => l.data <= limite(a))
  const atuais = doAno(ano)
  const anteriores = doAno(anoAnterior)

  const categorias = new Map<string, ComparacaoCategoria>()
  const somar = (lista: Lancamento[], campo: 'atual' | 'anterior') => {
    for (const { nome, valor } of gastosPorCategoria(lista)) {
      const linha = categorias.get(nome) ?? { nome, atual: 0, anterior: 0 }
      linha[campo] = valor
      categorias.set(nome, linha)
    }
  }
  somar(atuais, 'atual')
  somar(anteriores, 'anterior')

  return {
    anoAnterior,
    atual: resumir(atuais),
    anterior: resumir(anteriores),
    ate,
    temAnterior: anteriores.length > 0,
    categorias: [...categorias.values()].sort((a, b) => b.atual - a.atual || b.anterior - a.anterior),
  }
}

export interface DestaquesSobra {
  melhor: ResumoMes
  pior: ResumoMes
  media: number
}

/** Melhor e pior mês de sobra e a média, entre os meses com registro. */
export function destaquesDaSobra(meses: ResumoMes[]): DestaquesSobra | null {
  const comRegistro = meses.filter((m) => m.temRegistro)
  if (comRegistro.length === 0) return null
  return {
    melhor: comRegistro.reduce((a, b) => (b.sobra > a.sobra ? b : a)),
    pior: comRegistro.reduce((a, b) => (b.sobra < a.sobra ? b : a)),
    media: Math.round(comRegistro.reduce((soma, m) => soma + m.sobra, 0) / comRegistro.length),
  }
}

/** Categoria cujo gasto mais aumentou de um ano para o outro, se alguma aumentou. */
export function categoriaQueMaisCresceu(categorias: ComparacaoCategoria[]): ComparacaoCategoria | null {
  const maior = categorias.reduce<ComparacaoCategoria | null>(
    (a, b) => (!a || b.atual - b.anterior > a.atual - a.anterior ? b : a),
    null,
  )
  return maior && maior.atual > maior.anterior ? maior : null
}
