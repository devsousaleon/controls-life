import { describe, expect, it } from 'vitest'
import { mesesAnterioresDoOrcamento, orcamentoDoMes, sugestoesDeLimite } from '../dominio/orcamento'
import { aindaVaoCair, recorrenciasDoMes } from '../dominio/recorrencias'
import { DADOS_INICIAIS, type Lancamento, type LancamentoFixo, type Livro } from '../dominio/tipos'

let proximo = 0
const lanc = (extra: Partial<Lancamento>): Lancamento => ({
  id: String(proximo++), tipo: 'gasto', nome: 'Mercado', valor: 1000, categoria: 'Mercado',
  data: '2026-12-05', observacao: '', fixoId: null, ...extra,
})
const fixo = (extra: Partial<LancamentoFixo>): LancamentoFixo => ({
  id: 'aluguel', tipo: 'gasto', nome: 'Aluguel', valor: 165000, categoria: 'Moradia',
  observacao: '', dia: 5, ultimoMes: '2026-12', ...extra,
})
const livroCom = (extra: Partial<Livro>): Livro => ({ ...DADOS_INICIAIS, ...extra })

/** Uma cobrança por mês, com os valores dados, terminando em `ultimo`. */
function mensal(nome: string, dia: number, valores: number[], ultimo: string, categoria = 'Assinaturas') {
  const [ano = 0, mes = 0] = ultimo.split('-').map(Number)
  return valores.map((valor, i) => {
    const d = new Date(ano, mes - 1 - (valores.length - 1 - i), dia)
    const data = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
    return lanc({ nome, valor, data, categoria })
  })
}

describe('recorrências', () => {
  it('encontra um gasto que cai uma vez por mês, com valor parecido, em 3 meses seguidos', () => {
    const livro = livroCom({ lancamentos: mensal('Netflix', 12, [4490, 4490, 4490], '2026-12') })
    const { recorrencias, porMes } = recorrenciasDoMes(livro, '2026-12')
    expect(recorrencias).toHaveLength(1)
    expect(recorrencias[0]).toMatchObject({ nome: 'Netflix', origem: 'detectada', dia: 12, valor: 4490, cobradaNoMes: true })
    expect(recorrencias[0]!.historico).toEqual([null, null, null, 4490, 4490, 4490])
    expect(porMes).toBe(4490)
  })

  it('não conta o que aparece só 2 meses, nem lugares com várias compras no mês', () => {
    const livro = livroCom({
      lancamentos: [
        ...mensal('Spotify', 18, [2390, 2390], '2026-12'),
        ...mensal('Padaria', 3, [800, 900, 850], '2026-12'),
        lanc({ nome: 'Padaria', data: '2026-12-10', valor: 700 }),
      ],
    })
    expect(recorrenciasDoMes(livro, '2026-12').recorrencias).toEqual([])
  })

  it('ainda conta como ativa quando a cobrança do mês não caiu, e aparece em "ainda vão cair"', () => {
    const livro = livroCom({ lancamentos: mensal('Spotify', 27, [2390, 2390, 2390], '2026-11') })
    const { recorrencias, paradas } = recorrenciasDoMes(livro, '2026-12')
    expect(paradas).toEqual([])
    expect(recorrencias[0]!.cobradaNoMes).toBe(false)
    expect(aindaVaoCair(recorrencias).map((r) => r.nome)).toEqual(['Spotify'])
  })

  it('separa as que pararam de cobrar', () => {
    const livro = livroCom({ lancamentos: mensal('Disney Plus', 9, [4390, 4390, 4390], '2026-09') })
    const { recorrencias, paradas } = recorrenciasDoMes(livro, '2026-12')
    expect(recorrencias).toEqual([])
    expect(paradas).toEqual([{ chave: 'disney plus', nome: 'Disney Plus', valor: 4390, ultimaCobranca: '2026-09-09' }])
  })

  it('aponta o último aumento de preço', () => {
    const livro = livroCom({ lancamentos: mensal('Academia', 8, [12990, 12990, 13990, 13990], '2026-12') })
    expect(recorrenciasDoMes(livro, '2026-12').recorrencias[0]!.aumento).toEqual({ de: 12990, para: 13990, desde: '2026-11' })
  })

  it('não aponta aumento em conta que varia todo mês', () => {
    const livro = livroCom({ lancamentos: mensal('Enel', 10, [18000, 19500, 18700, 20100], '2026-12') })
    const [luz] = recorrenciasDoMes(livro, '2026-12').recorrencias
    expect(luz!.origem).toBe('detectada')
    expect(luz!.aumento).toBeNull()
  })

  it('não junta valores muito diferentes como a mesma conta', () => {
    const livro = livroCom({ lancamentos: mensal('Loja', 8, [5000, 5000, 9000], '2026-12') })
    expect(recorrenciasDoMes(livro, '2026-12').recorrencias).toEqual([])
  })

  it('inclui os "Todo mês" de gasto com o histórico dos lançamentos que geraram', () => {
    const livro = livroCom({
      fixos: [fixo({}), fixo({ id: 'salario', tipo: 'ganho', nome: 'Salário', categoria: 'Salário' })],
      lancamentos: [
        lanc({ fixoId: 'aluguel', valor: 160000, data: '2026-11-05', nome: 'Aluguel' }),
        lanc({ fixoId: 'aluguel', valor: 165000, data: '2026-12-05', nome: 'Aluguel' }),
      ],
    })
    const [aluguel, ...resto] = recorrenciasDoMes(livro, '2026-12').recorrencias
    expect(resto).toEqual([])
    expect(aluguel).toMatchObject({ chave: 'fixo:aluguel', origem: 'fixo', valor: 165000, cobradaNoMes: true })
    expect(aluguel!.aumento).toEqual({ de: 160000, para: 165000, desde: '2026-12' })
  })
})

describe('orçamento', () => {
  const hoje = '2026-12-20'

  it('projeta o fim do mês com o ritmo dos variáveis e as contas que ainda vão cair', () => {
    const livro = livroCom({
      limites: { Mercado: 110000, Assinaturas: 10000 },
      lancamentos: [
        lanc({ valor: 40000, data: '2026-12-04' }),
        lanc({ valor: 40000, data: '2026-12-15' }),
        ...mensal('Netflix', 22, [4490, 4490, 4490], '2026-11'),
      ],
    })
    const orcamento = orcamentoDoMes(livro, '2026-12', hoje)!
    const mercado = orcamento.linhas.find((l) => l.categoria === 'Mercado')!
    // 800 em 20 dias: 40 por dia nos 11 que faltam.
    expect(mercado.projecao).toBe(80000 + 44000)
    expect(mercado.porDia).toBe(Math.floor(30000 / 12))
    const assinaturas = orcamento.linhas.find((l) => l.categoria === 'Assinaturas')!
    expect(assinaturas).toMatchObject({ gasto: 0, aCair: 4490, projecao: 4490 })
    expect(orcamento.projecao).toBe(124000 + 4490)
    expect(orcamento.fracaoDoMes).toBeCloseTo(20 / 31)
    expect(orcamento.acumulado[19]).toBe(80000)
  })

  it('fora do mês atual não projeta', () => {
    const livro = livroCom({ limites: { Mercado: 50000 }, lancamentos: [lanc({ data: '2026-11-04' })] })
    const orcamento = orcamentoDoMes(livro, '2026-11', hoje)!
    expect(orcamento.projecao).toBeNull()
    expect(orcamento.linhas[0]!.porDia).toBeNull()
    expect(orcamento.fracaoDoMes).toBe(1)
  })

  it('sem limites não há orçamento', () => {
    expect(orcamentoDoMes(livroCom({}), '2026-12', hoje)).toBeNull()
  })

  it('sugere subir quem passou do limite e baixar quem quase não usou', () => {
    const livro = livroCom({
      limites: { Mercado: 100000, Lazer: 30000 },
      lancamentos: [
        lanc({ valor: 120000, data: '2026-11-03' }),
        lanc({ valor: 125000, data: '2026-10-03' }),
        lanc({ valor: 90000, data: '2026-09-03' }),
        lanc({ categoria: 'Lazer', valor: 5000, data: '2026-11-03' }),
        lanc({ categoria: 'Lazer', valor: 8000, data: '2026-10-03' }),
        lanc({ categoria: 'Lazer', valor: 6000, data: '2026-09-03' }),
      ],
    })
    expect(sugestoesDeLimite(livro, '2026-12')).toEqual([
      { categoria: 'Mercado', atual: 100000, sugerido: 112000, motivo: 'subir', vezes: 2, meses: 3 },
      { categoria: 'Lazer', atual: 30000, sugerido: 7000, motivo: 'baixar', vezes: 3, meses: 3 },
    ])
  })

  it('mede os meses anteriores com os limites de hoje', () => {
    const livro = livroCom({
      limites: { Mercado: 100000 },
      lancamentos: [lanc({ valor: 80000, data: '2026-11-03' }), lanc({ categoria: 'Lazer', valor: 9000, data: '2026-11-04' })],
    })
    expect(mesesAnterioresDoOrcamento(livro, '2026-12')).toEqual([{ mes: '2026-11', gasto: 80000, limite: 100000 }])
  })
})
