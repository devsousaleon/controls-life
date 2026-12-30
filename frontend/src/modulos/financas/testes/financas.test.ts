import { describe, expect, it } from 'vitest'
import { criarCategoria, removerCategoria, renomearCategoria, usoDasCategorias } from '../dominio/categorias'
import { formatarDecimal, lerDinheiro } from '../dominio/dinheiro'
import { diasDoMes, diaVizinho, intervaloDoMes, lancamentosEntre, moverIntervalo, ultimosDias } from '../dominio/periodo'
import { adicionar, ajustarSaldos, dataNoMes, editar, encerrarFixo, excluir, lancarFixos } from '../dominio/livro'
import { faturaEmAberto, filtrarCategoria, filtrarTipo, gastosPorCategoria, lancamentosDe, passaNoFiltro, passaNosFiltros, resumir, SEM_FILTRO, resumoPorMes, saldosAtuais } from '../dominio/resumo'
import { CATEGORIAS_INICIAIS, DADOS_INICIAIS, type CamposLancamento, type Livro, type TipoLancamento } from '../dominio/tipos'
import { gerarCsv } from '../funcionalidades/exportarCsv'
import { validarCategoria } from '../validacao/validarCategoria'
import { validarDados } from '../validacao/validarDados'
import { validarLancamento } from '../validacao/validarLancamento'
import { validarSaldos } from '../validacao/validarSaldos'

const HOJE = '2026-12-16'
const campos = (extra: Partial<CamposLancamento> = {}): CamposLancamento => ({
  tipo: 'gasto', pagamento: 'conta', nome: 'Aluguel', valor: 130000, categoria: 'Moradia',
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
    const ajustado = ajustarSaldos(livro, { caixa: 100000, investido: 960000 })
    expect(saldosAtuais(ajustado)).toEqual({ caixa: 100000, investido: 960000 })
    expect(ajustado.lancamentos).toBe(livro.lancamentos)
  })
})

describe('cartão', () => {
  const inicio: Livro = { ...DADOS_INICIAIS, inicial: { caixa: 20500, investido: 0 } }
  const compra = somar(inicio, 'c', { pagamento: 'cartao', valor: 20000, data: '2026-12-02' })

  it('a compra vai para a fatura e conta como gasto, sem sair do caixa', () => {
    expect([saldosAtuais(compra).caixa, faturaEmAberto(compra.lancamentos)]).toEqual([20500, 20000])
    expect(resumir(compra.lancamentos)).toMatchObject({ gastos: 20000, sobra: 0 })
  })

  it('pagar a fatura sai do caixa sem contar como gasto de novo', () => {
    const paga = somar(compra, 'p', { tipo: 'fatura', valor: 20000, data: '2026-12-10' })
    expect([saldosAtuais(paga).caixa, faturaEmAberto(paga.lancamentos)]).toEqual([500, 0])
    expect(resumir(paga.lancamentos)).toMatchObject({ gastos: 20000, sobra: -20000 })
  })

  it('pagamento parcial e estorno abatem a fatura', () => {
    const parcial = somar(compra, 'p', { tipo: 'fatura', valor: 5000, data: '2026-12-10' })
    const estorno = somar(parcial, 'e', { tipo: 'ganho', pagamento: 'cartao', valor: 3000, data: '2026-12-11' })
    expect([saldosAtuais(estorno).caixa, faturaEmAberto(estorno.lancamentos)]).toEqual([15500, 12000])
  })

  it('pagar compras que não foram registradas não desconta das próximas', () => {
    const paga = somar(compra, 'p', { tipo: 'fatura', valor: 90000, data: '2026-12-02' })
    const depois = somar(paga, 'd', { pagamento: 'cartao', valor: 700, data: '2026-12-12' })
    expect([faturaEmAberto(paga.lancamentos), faturaEmAberto(depois.lancamentos)]).toEqual([0, 700])
  })

  it('guarda a forma de pagamento, e saves antigos contam como conta', () => {
    const fixo = somar(inicio, 'f', { pagamento: 'cartao' }, true)
    expect(validarDados(JSON.parse(JSON.stringify(fixo)))).toEqual(fixo)
    expect(lancarFixos(fixo, '2027-01-31').lancamentos.map((l) => l.pagamento)).toEqual(['cartao', 'cartao'])
    const { pagamento: _, ...semPagamento } = compra.lancamentos[0]!
    const { fatura: __, ...semFatura } = CATEGORIAS_INICIAIS
    const antigo = validarDados({ ...compra, lancamentos: [semPagamento], categorias: semFatura })!
    expect([antigo.lancamentos[0]!.pagamento, antigo.categorias]).toEqual(['conta', CATEGORIAS_INICIAIS])
  })

  it('só gasto e ganho podem ser no cartão', () => {
    const r = validarLancamento(
      { tipo: 'investimento', pagamento: 'cartao', nome: 'x', valor: '1', categoria: 'Caixinha', data: HOJE, observacao: '' },
      HOJE, CATEGORIAS_INICIAIS.investimento,
    )
    expect(r.ok && r.campos.pagamento).toBe('conta')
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

describe('dias e intervalos', () => {
  it('anda pelos dias, passando de um mês para outro sem ir além de hoje', () => {
    expect(diaVizinho(null, '2026-12', -1, HOJE)).toBe('2026-12-15')
    expect(diaVizinho('2026-12-01', '2026-12', -1, HOJE)).toBe('2026-11-30')
    expect(diaVizinho('2026-11-30', '2026-11', 1, HOJE)).toBe('2026-12-01')
    expect(diaVizinho(HOJE, '2026-12', 1, HOJE)).toBeNull()
    expect(diaVizinho(null, '2026-12', 1, HOJE)).toBeNull()
    expect([diaVizinho(null, '2026-11', -1, HOJE), diaVizinho(null, '2026-11', 1, HOJE)]).toEqual(['2026-11-30', '2026-11-01'])
    expect(diasDoMes('2027-02')).toHaveLength(28)
  })

  it('move um período pelo próprio tamanho, sem passar de hoje', () => {
    expect(ultimosDias(30, HOJE)).toEqual({ inicio: '2026-11-17', fim: HOJE })
    expect(moverIntervalo(ultimosDias(30, HOJE), -1, HOJE)).toEqual({ inicio: '2026-10-18', fim: '2026-11-16' })
    expect(moverIntervalo({ inicio: '2026-12-01', fim: '2026-12-10' }, 1, HOJE)).toEqual({ inicio: '2026-12-07', fim: HOJE })
  })

  it('inclui as duas pontas', () => {
    const livro = ['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01'].reduce((l, data) => somar(l, data, { data }), DADOS_INICIAIS)
    expect(lancamentosEntre(livro.lancamentos, intervaloDoMes('2026-12')).map((l) => l.data)).toEqual(['2026-12-31', '2026-12-01'])
  })

  it('o filtro "investido" junta investimentos e resgates', () => {
    const passam = (filtro: Parameters<typeof passaNoFiltro>[1]) =>
      (['gasto', 'ganho', 'investimento', 'resgate'] as const).filter((tipo) => passaNoFiltro({ tipo }, filtro))
    expect(passam('investido')).toEqual(['investimento', 'resgate'])
    expect(passam('gasto')).toEqual(['gasto'])
    expect(passam('todos')).toHaveLength(4)
  })
})

describe('filtro por categoria', () => {
  it('vale só para gastos da categoria', () => {
    const filtro = filtrarCategoria(SEM_FILTRO, 'Outros')
    expect(passaNosFiltros({ tipo: 'gasto', categoria: 'Outros' }, filtro)).toBe(true)
    expect(passaNosFiltros({ tipo: 'ganho', categoria: 'Outros' }, filtro)).toBe(false)
    expect(passaNosFiltros({ tipo: 'gasto', categoria: 'Lazer' }, filtro)).toBe(false)
    expect(passaNosFiltros({ tipo: 'ganho', categoria: 'Outros' }, SEM_FILTRO)).toBe(true)
  })

  it('tipo e categoria que não combinam não ficam juntos', () => {
    const lazer = filtrarCategoria(SEM_FILTRO, 'Lazer')
    expect(filtrarTipo(lazer, 'gasto')).toEqual({ tipo: 'gasto', categoria: 'Lazer' })
    expect(filtrarTipo(lazer, 'ganho')).toEqual({ tipo: 'ganho', categoria: null })
    expect(filtrarCategoria(filtrarTipo(SEM_FILTRO, 'ganho'), 'Lazer')).toEqual({ tipo: 'todos', categoria: 'Lazer' })
    expect(filtrarCategoria(filtrarTipo(SEM_FILTRO, 'ganho'), null)).toEqual({ tipo: 'ganho', categoria: null })
  })
})

describe('categorias', () => {
  it('cria antes de Outros, sem repetir', () => {
    const livro = criarCategoria(DADOS_INICIAIS, 'gasto', ' Pets ')
    expect(livro.categorias.gasto.slice(-2)).toEqual(['Pets', 'Outros'])
    expect(criarCategoria(livro, 'gasto', 'PETS')).toBe(livro)
    expect(validarDados(JSON.parse(JSON.stringify(livro)))).toEqual(livro)
  })

  it('renomear e remover levam junto lançamentos e fixos do mesmo tipo', () => {
    const livro = somar(somar(DADOS_INICIAIS, 'f', {}, true), 'g', { tipo: 'ganho', categoria: 'Moradia' })
    const novo = renomearCategoria(livro, 'gasto', 'Moradia', 'Casa')
    expect([novo.categorias.gasto[0], novo.lancamentos[0]!.categoria, novo.fixos[0]!.categoria]).toEqual(['Casa', 'Casa', 'Casa'])
    expect(novo.lancamentos[1]!.categoria).toBe('Moradia')
    expect(usoDasCategorias(novo, 'gasto').get('Casa')).toBe(1)
    const sem = removerCategoria(novo, 'gasto', 'Casa')
    expect([sem.categorias.gasto.includes('Casa'), sem.lancamentos[0]!.categoria, sem.fixos[0]!.categoria]).toEqual([false, 'Outros', 'Outros'])
  })

  it('protege Outros e nomes repetidos', () => {
    expect(removerCategoria(DADOS_INICIAIS, 'gasto', 'Outros')).toBe(DADOS_INICIAIS)
    expect(renomearCategoria(DADOS_INICIAIS, 'gasto', 'Outros', 'X')).toBe(DADOS_INICIAIS)
    expect(renomearCategoria(DADOS_INICIAIS, 'gasto', 'Lazer', 'saude')).toBe(DADOS_INICIAIS)
    expect(validarCategoria(DADOS_INICIAIS, 'gasto', 'saude')).toBe('Esta categoria já existe.')
    expect(validarCategoria(DADOS_INICIAIS, 'gasto', 'LAZER', 'Lazer')).toBeNull()
    expect(validarCategoria(DADOS_INICIAIS, 'gasto', ' ')).toBe('Informe um nome.')
  })

  it('saves antigos recebem as categorias iniciais, e listas inválidas são recusadas', () => {
    const { categorias: _, ...antigo } = somar(DADOS_INICIAIS, 'a', {})
    expect(validarDados(antigo)).toEqual({ ...antigo, categorias: CATEGORIAS_INICIAIS })
    expect(validarDados({ ...antigo, categorias: { gasto: 'x' } })).toBeNull()
    const semReserva = { gasto: ['A'], ganho: [], investimento: [], resgate: [] }
    expect(validarDados({ ...antigo, categorias: semReserva })!.categorias.gasto).toEqual(['A', 'Outros'])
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
  const form = { tipo: 'gasto' as const, pagamento: 'conta' as const, nome: 'Pão', valor: '5,00', categoria: 'Mercado', data: HOJE, observacao: '' }
  const erros = (extra: object) => {
    const r = validarLancamento({ ...form, ...extra }, HOJE, CATEGORIAS_INICIAIS.gasto)
    return r.ok ? [] : Object.keys(r.erros)
  }

  it('aponta o campo com problema', () => {
    expect(erros({})).toEqual([])
    expect(erros({ valor: '0' })).toEqual(['valor'])
    expect(erros({ nome: ' ' })).toEqual(['nome'])
    expect(erros({ categoria: 'Salário' })).toEqual(['categoria'])
    expect(erros({ data: '2026-12-17' })).toEqual(['data'])
  })

  it('aceita saldo negativo, inclusive o que o próprio formulário preenche', () => {
    for (const texto of [formatarDecimal(-21000), '-R$ 210,00', 'R$ -210', '−210']) {
      expect(validarSaldos({ caixa: texto, investido: '0' }), texto).toEqual({ ok: true, saldos: { caixa: -21000, investido: 0 } })
    }
    expect(validarSaldos({ caixa: '--5', investido: '-' }).ok).toBe(false)
  })

  it('lê os dados salvos e recusa os corrompidos', () => {
    const livro = somar(DADOS_INICIAIS, 'f', {}, true)
    expect(validarDados(JSON.parse(JSON.stringify(livro)))).toEqual(livro)
    expect(validarDados({ ...livro, lancamentos: [{ id: 'x', valor: 1.5 }] })).toBeNull()
  })

  it('protege textos no CSV', () => {
    const livro = somar(DADOS_INICIAIS, 'a', { nome: '=A1;"x"', valor: 5890 })
    expect(gerarCsv(livro.lancamentos).split('\r\n')[1]).toBe(`05/12/2026;Gasto;"'=A1;""x""";Moradia;-58,90;;Conta`)
  })
})
