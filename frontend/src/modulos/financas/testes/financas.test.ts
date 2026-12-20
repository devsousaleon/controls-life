import { describe, expect, it } from 'vitest'
import { lerDinheiro } from '../dominio/dinheiro'
import { adicionar, ajustarSaldos, dataNoMes, editar, encerrarFixo, excluir, lancarFixos } from '../dominio/livro'
import { gastosPorCategoria, lancamentosDe, resumir, resumoPorMes, saldosAtuais } from '../dominio/resumo'
import { DADOS_INICIAIS, type CamposLancamento, type Livro, type TipoLancamento } from '../dominio/tipos'
import { gerarCsv } from '../funcionalidades/exportarCsv'
import { validarDados } from '../validacao/validarDados'
import { validarLancamento } from '../validacao/validarLancamento'

const HOJE = '2026-12-16'
const campos = (extra: Partial<CamposLancamento> = {}): CamposLancamento => ({
  tipo: 'gasto', nome: 'Aluguel', valor: 130000, categoria: 'Moradia',
  data: '2026-12-05', observacao: '', ...extra,
})
const somar = (livro: Livro, id: string, extra: Partial<CamposLancamento>, mensal = false, hoje = HOJE) =>
  adicionar(livro, campos(extra), { id, mensal, hoje })
const datas = (livro: Livro) => livro.lancamentos.map((l) => l.data)

describe('dinheiro', () => {
  it('lê os formatos comuns em centavos', () => {
    const casos = { '58,90': 5890, '58,9': 5890, '58.90': 5890, '1.234,56': 123456, '1.200': 120000, 'R$ 10': 1000, '0': 0 }
    for (const [texto, centavos] of Object.entries(casos)) expect(lerDinheiro(texto), texto).toBe(centavos)
  })
  it('recusa o que não é valor', () => {
    for (const texto of ['', 'abc', '-5', '1,234', '1.2.3', '12,', '9999999999999']) {
      expect(lerDinheiro(texto), texto).toBeNull()
    }
  })
})

describe('saldos', () => {
  const tipos: [TipoLancamento, number][] = [['ganho', 485000], ['gasto', 214470], ['investimento', 80000], ['resgate', 10000]]
  const livro = tipos.reduce(
    (l, [tipo, valor]) => somar(l, tipo, { tipo, valor }),
    { ...DADOS_INICIAIS, inicial: { caixa: 131240, investido: 880000 } } as Livro,
  )

  it('investir sai do caixa sem virar gasto', () => {
    expect(saldosAtuais(livro)).toEqual({ caixa: 331770, investido: 950000 })
    expect(resumir(livro.lancamentos)).toEqual({ ganhos: 485000, gastos: 214470, investido: 70000, sobra: 200530 })
  })

  it('ajustar saldos não altera ganhos nem gastos', () => {
    const ajustado = ajustarSaldos(livro, { caixa: 100000, investido: 960000 }, HOJE)
    expect(saldosAtuais(ajustado)).toEqual({ caixa: 100000, investido: 960000 })
    expect(ajustado.conferencias).toEqual([
      { data: HOJE, informado: { caixa: 100000, investido: 960000 }, calculado: { caixa: 331770, investido: 950000 } },
    ])
    expect(ajustado.lancamentos).toBe(livro.lancamentos)
  })
})

describe('períodos', () => {
  const livro = [
    { data: '2026-12-01', valor: 100 }, { data: '2026-12-10', valor: 300, categoria: 'Lazer' },
    { data: '2026-12-12', valor: 50 }, { data: '2026-11-30', valor: 999 }, { data: '2025-12-01', valor: 7 },
  ].reduce((l, extra, i) => somar(l, String(i), extra), DADOS_INICIAIS)

  it('separa mês e ano e soma por categoria', () => {
    expect(lancamentosDe(livro.lancamentos, '2026-12').map((l) => l.data)).toEqual(['2026-12-12', '2026-12-10', '2026-12-01'])
    expect(lancamentosDe(livro.lancamentos, '2026').length).toBe(4)
    expect(gastosPorCategoria(lancamentosDe(livro.lancamentos, '2026-12'))).toEqual([
      { nome: 'Lazer', valor: 300 }, { nome: 'Moradia', valor: 150 },
    ])
    const meses = resumoPorMes(livro.lancamentos, '2026')
    expect([meses.length, meses[10]!.gastos, meses[11]!.gastos, meses[0]!.temRegistro]).toEqual([12, 999, 450, false])
  })
})

describe('lançamentos fixos', () => {
  const livro = somar(DADOS_INICIAIS, 'f', { data: '2026-10-31' }, true)

  it('usa o último dia em meses curtos', () => {
    expect(dataNoMes('2027-02', 31)).toBe('2027-02-28')
    expect(datas(livro)).toEqual(['2026-10-31', '2026-11-30'])
  })

  it('lança só o que venceu, uma vez, inclusive na virada do ano', () => {
    expect(lancarFixos(livro, HOJE)).toBe(livro)
    const depois = lancarFixos(livro, '2027-01-31')
    expect(datas(depois).slice(2)).toEqual(['2026-12-31', '2027-01-31'])
    expect(lancarFixos(depois, '2027-01-31')).toBe(depois)
  })

  it('excluir um mês não o traz de volta, e encerrar mantém o passado', () => {
    const sem = excluir(livro, 'f:2026-11')
    expect(datas(lancarFixos(sem, HOJE))).toEqual(['2026-10-31'])
    expect(datas(lancarFixos(encerrarFixo(livro, 'f'), '2027-03-31'))).toEqual(datas(livro))
  })

  it('editar vale só para o mês ou também para os próximos', () => {
    const opcoes = { id: 'x', hoje: HOJE }
    const novo = campos({ valor: 150000, data: '2026-11-30' })
    const valores = (l: Livro) => lancarFixos(l, '2026-12-31').lancamentos.map((i) => i.valor)
    expect(valores(editar(livro, 'f:2026-11', novo, { ...opcoes, mensal: false }))).toEqual([130000, 150000, 130000])
    expect(valores(editar(livro, 'f:2026-11', novo, { ...opcoes, mensal: true }))).toEqual([130000, 150000, 150000])
  })

  it('um lançamento comum pode virar fixo sem duplicar', () => {
    const comum = somar(DADOS_INICIAIS, 'a', { data: '2026-11-05' })
    const fixo = editar(comum, 'a', campos({ data: '2026-11-05' }), { id: 'x', hoje: HOJE, mensal: true })
    expect(datas(fixo)).toEqual(['2026-11-05', '2026-12-05'])
  })
})

describe('validação e exportação', () => {
  const form = { tipo: 'gasto' as const, nome: 'Pão', valor: '5,00', categoria: 'Mercado', data: HOJE, observacao: '' }
  const erros = (extra: object) => {
    const r = validarLancamento({ ...form, ...extra }, HOJE, DADOS_INICIAIS.categorias)
    return r.ok ? [] : Object.keys(r.erros)
  }

  it('aponta o campo com problema', () => {
    expect(erros({})).toEqual([])
    expect(erros({ valor: '0' })).toEqual(['valor'])
    expect(erros({ nome: ' ' })).toEqual(['nome'])
    expect(erros({ categoria: 'Salário' })).toEqual(['categoria'])
    expect(erros({ data: '2026-12-17' })).toEqual(['data'])
  })

  it('lê os dados salvos e recusa os corrompidos', () => {
    const livro = somar(DADOS_INICIAIS, 'f', {}, true)
    expect(validarDados(JSON.parse(JSON.stringify(livro)))).toEqual(livro)
    expect(validarDados({ ...livro, lancamentos: [{ id: 'x', valor: 1.5 }] })).toBeNull()
    // Dados salvos antes das categorias, limites e metas continuam abrindo.
    const { categorias: _c, limites: _l, regras: _r, metas: _m, conferencias: _f, ...antigo } = livro
    expect(validarDados(JSON.parse(JSON.stringify(antigo)))).toEqual(livro)
    expect(validarDados({ ...livro, metas: [{ id: 'm' }] })).toBeNull()
  })

  it('protege textos no CSV', () => {
    const livro = somar(DADOS_INICIAIS, 'a', { nome: '=A1;"x"', valor: 5890 })
    expect(gerarCsv(livro.lancamentos).split('\r\n')[1]).toBe(`05/12/2026;Gasto;"'=A1;""x""";Moradia;-58,90;`)
  })
})
