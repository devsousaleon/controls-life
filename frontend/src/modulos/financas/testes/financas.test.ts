import { describe, expect, it } from 'vitest'
import { lembreteDaFatura, parcelasFuturas, separarFaturas, ultimoFechamento, vencimentoDe } from '../dominio/cartao'
import { preverFimDoMes } from '../dominio/previsao'
import { montarItens } from '../dominio/importacao/classificar'
import { criarCategoria, definirLimite, removerCategoria, renomearCategoria, usoDasCategorias } from '../dominio/categorias'
import { formatarDecimal, lerDinheiro } from '../dominio/dinheiro'
import { diasDoMes, diaVizinho, intervaloDoMes, lancamentosEntre, moverIntervalo, ultimosDias } from '../dominio/periodo'
import { adicionar, ajustarSaldos, dataNoMes, diferencaDoBanco, dividir, editar, encerrarFixo, excluir, lancarFixos, somarNoCaixa } from '../dominio/livro'
import { faturaEmAberto, filtrarCategoria, filtrarTipo, gastosPorCategoria, lancamentosDe, passaNoFiltro, passaNosFiltros, resumir, SEM_FILTRO, resumoPorMes, saldosAtuais, usoDosLimites } from '../dominio/resumo'
import { CATEGORIAS_INICIAIS, DADOS_INICIAIS, type CamposLancamento, type Livro, type TipoLancamento } from '../dominio/tipos'
import { gerarCsv } from '../funcionalidades/exportarCsv'
import { validarCategoria } from '../validacao/validarCategoria'
import { validarDados } from '../validacao/validarDados'
import { validarDatasDoCartao } from '../validacao/validarDatasDoCartao'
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

describe('faturas do cartão', () => {
  const datasDoCartao = { fechamento: 3, vencimento: 10 }
  const comprar = (livro: Livro, id: string, data: string, valor: number) => somar(livro, id, { pagamento: 'cartao', data, valor })
  const livro: Livro = [['a', '2026-11-20', 1000], ['b', '2026-12-02', 200], ['c', '2026-12-03', 30], ['d', '2026-12-15', 4]]
    .reduce((l, [id, data, valor]) => comprar(l, id as string, data as string, valor as number), { ...DADOS_INICIAIS, cartao: datasDoCartao } as Livro)
  const pagar = (valor: number, data = '2026-12-09') => somar(livro, 'p', { tipo: 'fatura', valor, data })
  const valores = (l: Livro, hoje = HOJE) => {
    const { fechada, atual } = separarFaturas(l.lancamentos, datasDoCartao, hoje)
    return [fechada.valor, atual.valor]
  }

  it('acha o fechamento e o vencimento, inclusive na virada do ano e em meses curtos', () => {
    expect([ultimoFechamento(datasDoCartao, '2026-12-03'), ultimoFechamento(datasDoCartao, '2027-01-02')]).toEqual(['2026-12-03', '2026-12-03'])
    expect(ultimoFechamento({ fechamento: 31, vencimento: 7 }, '2027-02-28')).toBe('2027-02-28')
    expect(vencimentoDe({ fechamento: 28, vencimento: 5 }, '2026-12-28')).toBe('2027-01-05')
    expect(vencimentoDe(datasDoCartao, '2026-12-03')).toBe('2026-12-10')
  })

  it('a compra do dia do fechamento fica para a próxima, e o pagamento quita a mais antiga', () => {
    expect(valores(livro)).toEqual([1200, 34])
    expect(valores(pagar(1200))).toEqual([0, 34])
    expect(valores(pagar(700))).toEqual([500, 34])
    expect(valores(pagar(1210))).toEqual([0, 24])
  })

  it('lembra três dias antes e de novo no dia, até ser paga', () => {
    expect(lembreteDaFatura(livro, '2026-12-06')).toBeNull()
    expect(lembreteDaFatura(livro, '2026-12-07')).toEqual({ id: '2026-12-10:antes', valor: 1200, vencimento: '2026-12-10' })
    expect([lembreteDaFatura(livro, '2026-12-10')!.id, lembreteDaFatura(livro, '2026-12-12')!.id]).toEqual(['2026-12-10:dia', '2026-12-10:dia'])
    expect(lembreteDaFatura(pagar(1200), '2026-12-10')).toBeNull()
    expect(lembreteDaFatura({ ...livro, cartao: null }, '2026-12-10')).toBeNull()
  })

  it('valida os dias e ignora datas salvas inválidas', () => {
    expect(validarDatasDoCartao({ fechamento: ' 3', vencimento: '10' })).toEqual({ ok: true, datas: datasDoCartao })
    expect(validarDatasDoCartao({ fechamento: '0', vencimento: '32' })).toMatchObject({ ok: false, erros: { fechamento: expect.any(String), vencimento: expect.any(String) } })
    expect(validarDados({ ...livro, cartao: { fechamento: 40, vencimento: 1 } })!.cartao).toBeNull()
  })
})

describe('compras parceladas', () => {
  const base: Livro = { ...DADOS_INICIAIS, cartao: { fechamento: 3, vencimento: 10 } }
  const livro = adicionar(base, campos({ pagamento: 'cartao', valor: 10000, data: '2026-11-30' }), { id: 'x', mensal: false, hoje: HOJE, parcelas: 3 })

  it('divide sem perder centavos, uma por mês', () => {
    expect(dividir(10000, 3)).toEqual([3334, 3333, 3333])
    expect(livro.lancamentos.map((l) => [l.data, l.valor, l.parcela?.numero])).toEqual([
      ['2026-11-30', 3334, 1], ['2026-12-30', 3333, 2], ['2027-01-30', 3333, 3],
    ])
    expect(validarDados(JSON.parse(JSON.stringify(livro)))).toEqual(livro)
  })

  it('as que ainda não chegaram aparecem na fatura em que vencem', () => {
    expect(parcelasFuturas(livro, HOJE)).toEqual([{ mes: '2027-01', valor: 3333 }, { mes: '2027-02', valor: 3333 }])
    expect(separarFaturas(livro.lancamentos, base.cartao!, HOJE)).toMatchObject({ fechada: { valor: 3334 }, atual: { valor: 0, agendado: 3333 } })
  })

  it('editar descreve a compra toda, mas valor e data são da parcela; excluir tira todas', () => {
    const novo = editar(livro, 'x:2', campos({ pagamento: 'cartao', nome: 'Sofá', valor: 4000, data: '2026-12-28' }), { id: 'y', hoje: HOJE, mensal: false })
    expect(novo.lancamentos.map((l) => [l.nome, l.valor, l.data])).toEqual([['Sofá', 3334, '2026-11-30'], ['Sofá', 4000, '2026-12-28'], ['Sofá', 3333, '2027-01-30']])
    expect(excluir(somar(livro, 'outro', {}), 'x:2').lancamentos.map((l) => l.id)).toEqual(['outro'])
  })

  it('a parcela que vem na fatura do banco não duplica a lançada à mão', () => {
    const mov = (descricao: string) => ({ descricao, valor: -3330, origem: 'cartao' as const, data: '2026-12-03' })
    const itens = montarItens([mov('Sofa - Parcela 1/3'), mov('Outra - Parcela 1/4'), mov('Loja')], livro.lancamentos, HOJE)
    // A diferença de centavos precisa ser menor que o número de parcelas.
    expect(itens.map((i) => i.incluir)).toEqual([true, true, true])
    const exata = montarItens([{ ...mov('Sofa - Parcela 1/3'), valor: -3333 }], livro.lancamentos, HOJE)
    expect([exata[0]!.incluir, exata[0]!.aviso]).toEqual([false, 'Esta parcela já foi lançada.'])
  })
})

describe('previsão do mês', () => {
  const base = somar(somar({ ...DADOS_INICIAIS, inicial: { caixa: 100000, investido: 0 } }, 's', { tipo: 'ganho', valor: 50000, data: '2026-11-20' }, true),
    'g', { valor: 20000, data: '2026-11-25' }, true)
  const comCompra = somar(base, 'c', { pagamento: 'cartao', valor: 7000, data: '2026-12-10' })

  it('soma os fixos que faltam e desconta a fatura', () => {
    expect(preverFimDoMes(comCompra, HOJE)).toMatchObject({ fim: '2026-12-31', caixa: 130000, ganhos: 50000, gastos: 20000, fatura: 7000, final: 153000 })
    // Depois de lançados, os fixos já estão no caixa.
    expect(preverFimDoMes(lancarFixos(comCompra, '2026-12-28'), '2026-12-28')).toMatchObject({ ganhos: 0, gastos: 0, final: 153000 })
  })

  it('com as datas, só desconta a fatura que vence até o fim do mês', () => {
    expect(preverFimDoMes({ ...comCompra, cartao: { fechamento: 3, vencimento: 10 } }, HOJE).fatura).toBe(0)
    expect(preverFimDoMes({ ...comCompra, cartao: { fechamento: 20, vencimento: 28 } }, HOJE).fatura).toBe(7000)
  })
})

describe('limites', () => {
  it('mede o uso e acompanha a categoria renomeada ou removida', () => {
    const livro = definirLimite(definirLimite(somar(DADOS_INICIAIS, 'a', { valor: 900 }), 'Moradia', 1000), 'Lazer', 500)
    expect(usoDosLimites(livro.lancamentos, livro.limites)).toEqual([{ categoria: 'Moradia', limite: 1000, gasto: 900 }, { categoria: 'Lazer', limite: 500, gasto: 0 }])
    expect(renomearCategoria(livro, 'gasto', 'Moradia', 'Casa').limites).toEqual({ Casa: 1000, Lazer: 500 })
    expect(removerCategoria(livro, 'gasto', 'Lazer').limites).toEqual({ Moradia: 1000 })
    expect(definirLimite(livro, 'Lazer', null).limites).toEqual({ Moradia: 1000 })
  })
})

describe('saldo do banco', () => {
  it('compara com o caixa no dia informado e ajusta a diferença', () => {
    const livro = somar(somar({ ...DADOS_INICIAIS, inicial: { caixa: 10000, investido: 0 } }, 'a', { valor: 1000, data: '2026-12-01' }), 'b', { valor: 500, data: '2026-12-10' })
    const saldo = { valor: 9500, data: '2026-12-05' }
    expect(diferencaDoBanco(livro, saldo)).toBe(500)
    const ajustado = somarNoCaixa(livro, 500)
    expect([diferencaDoBanco(ajustado, saldo), saldosAtuais(ajustado).caixa]).toEqual([0, 9000])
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
