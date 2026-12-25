import { describe, expect, it } from 'vitest'
import { categoriasDe, criarCategoria, definirLimites, recategorizar, removerCategoria, sugestoesDeNome } from '../dominio/categorias'
import { formatarDecimal, lerDinheiro } from '../dominio/dinheiro'
import { agruparPorDia, filtrar, FILTROS_INICIAIS, filtrosAtivos, type Filtros } from '../dominio/filtros'
import { adicionar, ajustarSaldos, dataNoMes, editar, editarFixo, encerrarFixo, excluir, lancarFixos } from '../dominio/livro'
import { diasNoIntervalo, intervaloAnterior, intervaloDoAno, intervaloDoMes, lancamentosEntre, moverIntervalo, ultimosDias, ultimosDozeMeses } from '../dominio/periodo'
import { caixaPrevisto, patrimonioPorMes, proximasDoMes } from '../dominio/previsao'
import { gastosPorCategoria, lancamentosDe, resumir, resumoPorMes, saldosAtuais } from '../dominio/resumo'
import { DADOS_INICIAIS, type CamposLancamento, type Livro, type TipoLancamento } from '../dominio/tipos'
import { gerarCsv } from '../funcionalidades/exportarCsv'
import { nomeDoAnterior, textoDaComparacao } from '../funcionalidades/textos'
import { validarDados } from '../validacao/validarDados'
import { validarFixo } from '../validacao/validarFixo'
import { validarLancamento } from '../validacao/validarLancamento'
import { validarSaldos } from '../validacao/validarSaldos'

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
    const ajustado = ajustarSaldos(livro, { caixa: 100000, investido: 960000 })
    expect(saldosAtuais(ajustado)).toEqual({ caixa: 100000, investido: 960000 })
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

describe('intervalos', () => {
  it('compara o mês em andamento só até o mesmo dia', () => {
    const dezembro = intervaloDoMes('2026-12')
    expect(dezembro).toEqual({ inicio: '2026-12-01', fim: '2026-12-31' })
    expect(intervaloAnterior('mensal', dezembro, HOJE)).toEqual({ inicio: '2026-11-01', fim: '2026-11-16' })
    expect(intervaloAnterior('mensal', intervaloDoMes('2026-03'), HOJE)).toEqual(intervaloDoMes('2026-02'))
    expect(intervaloAnterior('mensal', intervaloDoMes('2027-03'), '2027-03-30').fim).toBe('2027-02-28')
    expect(intervaloAnterior('anual', intervaloDoAno('2026'), HOJE)).toEqual({ inicio: '2025-01-01', fim: '2025-12-16' })
  })

  it('move e compara um período livre pelo próprio tamanho, sem passar de hoje', () => {
    const trinta = ultimosDias(30, HOJE)
    expect([trinta.inicio, diasNoIntervalo(trinta)]).toEqual(['2026-11-17', 30])
    expect(intervaloAnterior('livre', trinta, HOJE)).toEqual({ inicio: '2026-10-18', fim: '2026-11-16' })
    expect(moverIntervalo(trinta, -1, HOJE)).toEqual({ inicio: '2026-10-18', fim: '2026-11-16' })
    expect(moverIntervalo({ inicio: '2026-12-01', fim: '2026-12-10' }, 1, HOJE)).toEqual({ inicio: '2026-12-07', fim: HOJE })
    expect(ultimosDozeMeses(HOJE)).toEqual({ inicio: '2025-12-17', fim: HOJE })
  })

  it('descreve a comparação', () => {
    const nome = nomeDoAnterior('mensal', { inicio: '2026-11-01', fim: '2026-11-16' }, true)
    expect(nome).toBe('em novembro, até o dia 16')
    expect(textoDaComparacao(150, 100, nome)).toBe('50% a mais que em novembro, até o dia 16')
    expect(textoDaComparacao(80, 100, 'em 2025')).toBe('20% a menos que em 2025')
    expect(textoDaComparacao(80, 0, 'em 2025')).toBe('Nenhum gasto registrado em 2025')
  })
})

describe('filtros', () => {
  const livro = [
    { data: '2026-12-01', valor: 100, nome: 'Café', categoria: 'Restaurantes' },
    { data: '2026-12-10', valor: 300, nome: 'Feira', categoria: 'Mercado' },
    { data: '2026-12-10', valor: 5000, nome: 'Salário', categoria: 'Salário', tipo: 'ganho' as const },
    { data: '2026-11-10', valor: 200, nome: 'Feira', categoria: 'Mercado' },
  ].reduce((l, extra, i) => somar(l, String(i), extra), DADOS_INICIAIS)
  const ids = (extra: Partial<Filtros>) =>
    filtrar(livro.lancamentos, { ...FILTROS_INICIAIS, ...extra }).map((l) => l.id)

  it('combina busca, tipo, categorias e faixa de valor', () => {
    expect(ids({ busca: 'cafe' })).toEqual(['0'])
    expect(ids({ tipo: 'gasto', categorias: ['Mercado', 'Restaurantes'] })).toEqual(['1', '0', '3'])
    expect(ids({ minimo: '2,00', maximo: '3,00' })).toEqual(['1', '3'])
    expect(ids({ minimo: 'abc' })).toHaveLength(4)
    expect(ids({ soFixos: true })).toEqual([])
    expect(ids({ ordem: 'maior' })).toEqual(['2', '1', '3', '0'])
    expect(ids({ ordem: 'antigos' })[0]).toBe('3')
  })

  it('conta só os filtros que escondem algo', () => {
    expect(filtrosAtivos({ ...FILTROS_INICIAIS, ordem: 'maior', todoHistorico: true, busca: ' ' })).toBe(0)
    expect(filtrosAtivos({ ...FILTROS_INICIAIS, minimo: '1', maximo: '2', soFixos: true })).toBe(2)
  })

  it('agrupa por dia com o total de cada um', () => {
    const grupos = agruparPorDia(lancamentosEntre(livro.lancamentos, intervaloDoMes('2026-12')))
    expect(grupos.map((g) => [g.data, g.total, g.itens.length])).toEqual([['2026-12-10', 4700, 2], ['2026-12-01', -100, 1]])
  })
})

describe('categorias e limites', () => {
  it('cria sem repetir e, ao remover, passa tudo para Outros', () => {
    let livro = criarCategoria(DADOS_INICIAIS, 'gasto', ' Pets ')
    expect(categoriasDe(livro, 'gasto').slice(-2)).toEqual(['Pets', 'Outros'])
    expect(criarCategoria(livro, 'gasto', 'pets')).toBe(livro)
    expect(criarCategoria(livro, 'gasto', 'mercado')).toBe(livro)

    livro = definirLimites(somar(livro, 'f', { categoria: 'Pets' }, true), [{ categoria: 'Pets', valor: 100 }])
    expect(validarDados(JSON.parse(JSON.stringify(livro)))).toEqual(livro)
    const sem = removerCategoria(livro, 'gasto', 'Pets')
    expect([sem.lancamentos[0]!.categoria, sem.fixos[0]!.categoria, sem.limites]).toEqual(['Outros', 'Outros', []])
    expect(removerCategoria(sem, 'gasto', 'Mercado')).toBe(sem)
  })

  it('troca a categoria só dos escolhidos do mesmo tipo', () => {
    const livro = somar(somar(somar(DADOS_INICIAIS, 'a', {}), 'b', {}), 'c', { tipo: 'ganho', categoria: 'Salário' })
    const novo = recategorizar(livro, new Set(['a', 'c']), 'gasto', 'Lazer')
    expect(novo.lancamentos.map((l) => l.categoria)).toEqual(['Lazer', 'Moradia', 'Salário'])
  })

  it('sugere nomes já usados com a categoria mais recente', () => {
    const livro = somar(somar(DADOS_INICIAIS, 'a', { nome: 'Padaria', categoria: 'Mercado', data: '2026-11-01' }), 'b', { nome: 'padaria', categoria: 'Restaurantes' })
    expect(sugestoesDeNome(livro, 'gasto')).toEqual([{ nome: 'padaria', categoria: 'Restaurantes' }])
    expect(sugestoesDeNome(livro, 'ganho')).toEqual([])
  })
})

describe('previsão e patrimônio', () => {
  const base: Livro = { ...DADOS_INICIAIS, inicial: { caixa: 1000, investido: 500 } }

  it('lista os fixos que faltam no mês e o caixa depois deles', () => {
    const livro = somar(somar(base, 'f', { data: '2026-11-20', valor: 100 }, true), 'g', { data: '2026-12-10', valor: 50 }, true)
    const previstas = proximasDoMes(livro, HOJE)
    expect(previstas.map((p) => p.data)).toEqual(['2026-12-20'])
    expect(caixaPrevisto(livro, previstas)).toBe(1000 - 100 - 50 - 100)
    expect(proximasDoMes(lancarFixos(livro, '2026-12-20'), '2026-12-20')).toEqual([])
  })

  it('mostra o patrimônio no fim de cada mês com registro', () => {
    const livro = somar(somar(base, 'a', { data: '2026-10-05', valor: 200 }), 'b', { data: '2026-12-01', tipo: 'investimento', valor: 300 })
    const meses = patrimonioPorMes(livro, '2026', HOJE)
    expect(meses[8]!.total).toBeNull()
    expect(meses.slice(9).map((m) => [m.caixa, m.investido, m.total])).toEqual([[800, 500, 1300], [800, 500, 1300], [500, 800, 1300]])
    expect(patrimonioPorMes(livro, '2027', HOJE).every((m) => m.total === null)).toBe(true)
  })

  it('editar um fixo muda só os próximos', () => {
    const livro = somar(DADOS_INICIAIS, 'f', { data: '2026-11-20' }, true)
    const { id: _, ultimoMes: __, ...fixo } = livro.fixos[0]!
    const editado = lancarFixos(editarFixo(livro, 'f', { ...fixo, valor: 5, dia: 18 }, HOJE), '2026-12-18')
    expect(editado.lancamentos.map((l) => [l.data, l.valor])).toEqual([['2026-11-20', 130000], ['2026-12-18', 5]])
  })

  it('valida o dia do fixo', () => {
    const form = { tipo: 'gasto' as const, nome: 'Luz', valor: '10', categoria: 'Pets', observacao: '', dia: '31' }
    expect(validarFixo(form, HOJE, ['Pets']).ok).toBe(true)
    expect(validarFixo({ ...form, dia: '32' }, HOJE, ['Pets'])).toEqual({ ok: false, erros: { dia: 'Informe um dia de 1 a 31.' } })
    expect(validarFixo(form, HOJE, ['Lazer']).ok).toBe(false)
  })
})

describe('validação e exportação', () => {
  const form = { tipo: 'gasto' as const, nome: 'Pão', valor: '5,00', categoria: 'Mercado', data: HOJE, observacao: '' }
  const erros = (extra: object) => {
    const r = validarLancamento({ ...form, ...extra }, HOJE)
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

  it('lê saves antigos, sem categorias próprias nem limites', () => {
    const { categorias: _, limites: __, ...antigo } = somar(DADOS_INICIAIS, 'a', {})
    expect(validarDados(antigo)).toEqual({ ...antigo, categorias: DADOS_INICIAIS.categorias, limites: [] })
    expect(validarDados({ ...antigo, limites: [{ categoria: 'Lazer', valor: -1 }] })).toBeNull()
    expect(validarDados({ ...antigo, categorias: { gasto: 'x' } })).toBeNull()
  })

  it('protege textos no CSV', () => {
    const livro = somar(DADOS_INICIAIS, 'a', { nome: '=A1;"x"', valor: 5890 })
    expect(gerarCsv(livro.lancamentos).split('\r\n')[1]).toBe(`05/12/2026;Gasto;"'=A1;""x""";Moradia;-58,90;`)
  })
})
