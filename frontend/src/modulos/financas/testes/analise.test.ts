import { describe, expect, it } from 'vitest'
import {
  categoriaQueMaisCresceu,
  categoriasComMedia,
  chaveDoEstabelecimento,
  compararAnos,
  destaquesDaSobra,
  diasNoMes,
  gastosAcumulados,
  gastosPorCategoriaEMes,
  maioresGastos,
  mediaDosMesesAnteriores,
  ondeMaisGastei,
  saldosPorMes,
  taxaDePoupanca,
  variacaoPercentual,
} from '../dominio/analise'
import { resumoPorMes } from '../dominio/resumo'
import { DADOS_INICIAIS, type Lancamento, type Livro } from '../dominio/tipos'

let proximo = 0
const lanc = (extra: Partial<Lancamento>): Lancamento => ({
  id: String(proximo++), tipo: 'gasto', nome: 'Mercado', valor: 1000, categoria: 'Mercado',
  data: '2026-12-05', observacao: '', fixoId: null, ...extra,
})

describe('comparações', () => {
  it('calcula variação e taxa de poupança', () => {
    expect(variacaoPercentual(120, 100)).toBe(20)
    expect(variacaoPercentual(80, 100)).toBe(-20)
    expect(variacaoPercentual(-50, -100)).toBe(50)
    expect(variacaoPercentual(10, 0)).toBeNull()
    expect(taxaDePoupanca({ ganhos: 1000, gastos: 800, investido: 100, sobra: 100 })).toBe(20)
    expect(taxaDePoupanca({ ganhos: 0, gastos: 800, investido: 0, sobra: -800 })).toBeNull()
  })

  it('faz a média só dos meses anteriores com registro', () => {
    const todos = [
      lanc({ data: '2026-11-02', valor: 300 }),
      lanc({ data: '2026-09-02', valor: 100 }),
      lanc({ data: '2026-12-02', valor: 9999 }),
      lanc({ data: '2026-01-02', valor: 9999 }),
    ]
    expect(mediaDosMesesAnteriores(todos, '2026-12', 6)).toMatchObject({ gastos: 200, meses: 2 })
    expect(mediaDosMesesAnteriores(todos, '2026-01', 6)).toBeNull()
  })

  it('compara categorias com a média dos meses anteriores', () => {
    const todos = [
      lanc({ data: '2026-12-01', valor: 500, categoria: 'Lazer' }),
      lanc({ data: '2026-11-01', valor: 200, categoria: 'Lazer' }),
      lanc({ data: '2026-10-01', valor: 100, categoria: 'Mercado' }),
    ]
    expect(categoriasComMedia(todos, '2026-12')).toEqual([{ nome: 'Lazer', valor: 500, media: 100 }])
    expect(categoriasComMedia(todos, '2026-10')).toEqual([{ nome: 'Mercado', valor: 100, media: null }])
  })
})

describe('gastos do mês', () => {
  const doMes = [
    lanc({ data: '2026-02-01', valor: 100 }),
    lanc({ data: '2026-02-03', valor: 50, fixoId: 'f' }),
    lanc({ data: '2026-02-03', valor: 25, tipo: 'ganho' }),
    lanc({ data: '2026-02-28', valor: 10, nome: 'Uber' }),
  ]

  it('acumula dia a dia', () => {
    expect(diasNoMes('2026-02')).toBe(28)
    expect(diasNoMes('2024-02')).toBe(29)
    const acumulado = gastosAcumulados(doMes, '2026-02')
    expect([acumulado.length, acumulado[0], acumulado[1], acumulado[2], acumulado[27]]).toEqual([28, 100, 100, 150, 160])
  })

  it('acha os maiores gastos', () => {
    expect(maioresGastos(doMes, 2).map((l) => l.valor)).toEqual([100, 50])
  })

  it('junta o mesmo lugar escrito de formas diferentes', () => {
    expect(chaveDoEstabelecimento('IFD*IFOOD 3/4')).toBe('ifood')
    expect(chaveDoEstabelecimento('Ifood')).toBe('ifood')
    expect(chaveDoEstabelecimento('MP *Loja Legal Parcela 2 de 5')).toBe('loja legal')
    expect(chaveDoEstabelecimento('Pix enviado: Maria Souza Lima')).toBe('maria souza')
    const lista = [
      lanc({ nome: 'IFD*IFOOD', valor: 30 }),
      lanc({ nome: 'Ifood', valor: 20 }),
      lanc({ nome: 'Ifood', valor: 25 }),
      lanc({ nome: 'Padaria', valor: 60 }),
    ]
    expect(ondeMaisGastei(lista)).toEqual([
      { chave: 'ifood', nome: 'Ifood', valor: 75, vezes: 3 },
      { chave: 'padaria', nome: 'Padaria', valor: 60, vezes: 1 },
    ])
  })
})

describe('visão do ano', () => {
  const todos = [
    lanc({ data: '2026-01-10', valor: 100, categoria: 'Lazer' }),
    lanc({ data: '2026-03-10', valor: 300, categoria: 'Lazer' }),
    lanc({ data: '2026-03-12', valor: 50, categoria: 'Mercado' }),
    lanc({ data: '2026-02-01', valor: 1000, tipo: 'ganho', categoria: 'Salário' }),
    lanc({ data: '2025-01-10', valor: 80, categoria: 'Lazer' }),
    lanc({ data: '2025-11-10', valor: 999, categoria: 'Mercado' }),
  ]

  it('monta o mapa de categorias por mês', () => {
    const mapa = gastosPorCategoriaEMes(todos, '2026')
    expect(mapa.map((l) => [l.nome, l.total])).toEqual([['Lazer', 400], ['Mercado', 50]])
    expect(mapa[0]!.meses.slice(0, 3)).toEqual([100, 0, 300])
  })

  it('calcula os saldos no fim de cada mês, só até o mês atual', () => {
    const livro: Livro = { ...DADOS_INICIAIS, inicial: { caixa: 500, investido: 0 }, lancamentos: todos }
    const saldos = saldosPorMes(livro, '2026', '2026-03')
    expect(saldos[0]).toEqual({ caixa: 500 - 80 - 999 - 100, investido: 0 })
    expect(saldos[2]).toEqual({ caixa: 500 - 80 - 999 - 100 + 1000 - 350, investido: 0 })
    expect(saldos[3]).toBeNull()
  })

  it('compara com o ano anterior no mesmo período', () => {
    const comparacao = compararAnos(todos, '2026', '2026-03-31')
    expect(comparacao.ate).toBe('03-31')
    // No meio de março, março de 2026 só conta até o dia 11; o de 2025 também.
    expect(compararAnos(todos, '2026', '2026-03-11').atual.gastos).toBe(400)
    expect(comparacao.anterior.gastos).toBe(80)
    expect(comparacao.atual.gastos).toBe(450)
    expect(comparacao.categorias).toEqual([
      { nome: 'Lazer', atual: 400, anterior: 80 },
      { nome: 'Mercado', atual: 50, anterior: 0 },
    ])
    expect(categoriaQueMaisCresceu(comparacao.categorias)?.nome).toBe('Lazer')
    expect(compararAnos(todos, '2026', '2027-01-05')).toMatchObject({ ate: null, anterior: { gastos: 1079 } })
  })

  it('acha o melhor e o pior mês de sobra', () => {
    const destaques = destaquesDaSobra(resumoPorMes(todos, '2026'))
    expect(destaques?.melhor.mes).toBe('2026-02')
    expect(destaques?.pior.mes).toBe('2026-03')
    expect(destaques?.media).toBe(Math.round((-100 + 1000 - 350) / 3))
    expect(destaquesDaSobra(resumoPorMes(todos, '2020'))).toBeNull()
  })
})
