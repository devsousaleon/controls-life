import { describe, expect, it } from 'vitest'
import { montarItens, regrasCorrigidas } from '../dominio/importacao/classificar'
import type { Movimento } from '../dominio/importacao/tipos'
import { importar } from '../dominio/livro'
import {
  aprenderRegras,
  criarCategoria,
  editarCategoria,
  excluirCategoria,
} from '../dominio/organizacao'
import {
  gastosRepetidos,
  lerParcela,
  parcelamentosEmAberto,
  parcelasPorMes,
  partesDosGastos,
  previsaoDoMes,
  progressoDaMeta,
  resumoDosLimites,
  sugestaoDeLimite,
} from '../dominio/planejamento'
import { DADOS_INICIAIS, type Lancamento, type Livro } from '../dominio/tipos'

let proximo = 0
const lanc = (extra: Partial<Lancamento>): Lancamento => ({
  id: String(proximo++), tipo: 'gasto', nome: 'Mercado', valor: 1000, categoria: 'Mercado',
  data: '2026-12-05', observacao: '', fixoId: null, ...extra,
})
const livroCom = (extra: Partial<Livro>): Livro => ({ ...DADOS_INICIAIS, ...extra })

describe('categorias', () => {
  const base = livroCom({
    lancamentos: [lanc({ categoria: 'Lazer' }), lanc({ categoria: 'Mercado' })],
    limites: { Lazer: 300, Mercado: 500 },
    regras: [{ chave: 'cinema', tipo: 'gasto', categoria: 'Lazer' }],
  })

  it('cria sem repetir nome', () => {
    const criado = criarCategoria(base, 'gasto', { nome: ' Pets ', cor: '#000000' })
    const nomes = typeof criado === 'string' ? [] : criado.categorias.gasto.map((c) => c.nome)
    expect(nomes.slice(-2)).toEqual(['Pets', 'Outros'])
    expect(criarCategoria(base, 'gasto', { nome: 'lazer', cor: '#000000' })).toBe('ja-existe')
    expect(criarCategoria(base, 'gasto', { nome: ' ', cor: '#000000' })).toBe('nome-vazio')
  })

  it('renomear leva lançamentos, limites e regras junto', () => {
    const r = editarCategoria(base, 'gasto', 'Lazer', { nome: 'Diversão', cor: '#123456' }) as Livro
    expect(r.lancamentos[0]!.categoria).toBe('Diversão')
    expect(r.limites).toEqual({ Diversão: 300, Mercado: 500 })
    expect(r.regras[0]!.categoria).toBe('Diversão')
    expect(r.categorias.gasto.find((c) => c.nome === 'Diversão')?.cor).toBe('#123456')
  })

  it('renomear para uma que já existe junta as duas e soma os limites', () => {
    const r = editarCategoria(base, 'gasto', 'Lazer', { nome: 'Mercado', cor: '#123456' }) as Livro
    expect(r.categorias.gasto.some((c) => c.nome === 'Lazer')).toBe(false)
    expect(r.lancamentos.map((l) => l.categoria)).toEqual(['Mercado', 'Mercado'])
    expect(r.limites).toEqual({ Mercado: 800 })
  })

  it('excluir manda para Outros, que não pode sair', () => {
    const r = excluirCategoria(base, 'gasto', 'Lazer') as Livro
    expect(r.lancamentos[0]!.categoria).toBe('Outros')
    expect(excluirCategoria(base, 'gasto', 'Outros')).toBe('protegida')
    expect(editarCategoria(base, 'gasto', 'Outros', { nome: 'Resto', cor: '#000000' })).toBe('protegida')
  })
})

describe('regras aprendidas na importação', () => {
  const mov = (descricao: string, valor: number): Movimento => ({ data: '2026-12-10', descricao, valor, origem: 'cartao' })

  it('lembra a categoria corrigida e usa na próxima importação', () => {
    const itens = montarItens([mov('IFD*IFOOD', -3000)], [], '2026-12-16')
    expect(itens[0]!.campos.categoria).toBe('Restaurantes')
    const corrigidos = itens.map((i) => ({ ...i, campos: { ...i.campos, categoria: 'Mercado' } }))
    const regras = regrasCorrigidas(corrigidos)
    expect(regras).toEqual([{ chave: 'ifood', tipo: 'gasto', categoria: 'Mercado' }])

    const livro = aprenderRegras(importar(DADOS_INICIAIS, corrigidos), regras)
    const depois = montarItens([mov('Ifood', -4500)], livro.lancamentos, '2026-12-16', [], livro.regras)
    expect(depois[0]!.campos.categoria).toBe('Mercado')
    // Um estorno (entrada) não vira gasto por causa da regra.
    expect(montarItens([mov('Ifood', 4500)], [], '2026-12-16', [], livro.regras)[0]!.campos.tipo).toBe('ganho')
  })

  it('não aprende com itens desmarcados nem sem correção', () => {
    const itens = montarItens([mov('Uber', -2000)], [], '2026-12-16')
    expect(regrasCorrigidas(itens)).toEqual([])
    expect(regrasCorrigidas(itens.map((i) => ({ ...i, incluir: false, campos: { ...i.campos, categoria: 'Lazer' } })))).toEqual([])
  })
})

describe('limites', () => {
  const doMes = [lanc({ categoria: 'Lazer', valor: 290 }), lanc({ categoria: 'Mercado', valor: 100 }), lanc({ categoria: 'Saúde', valor: 700 })]

  it('compara com o limite e divide o que sobra pelos dias', () => {
    const r = resumoDosLimites({ Lazer: 300, Mercado: 1000, Saúde: 500 }, doMes, '2026-12', '2026-12-22')!
    expect(r.linhas.map((l) => [l.categoria, l.situacao])).toEqual([['Saúde', 'passou'], ['Lazer', 'perto'], ['Mercado', 'ok']])
    expect([r.limite, r.gasto, r.restante, r.diasRestantes, r.porDia]).toEqual([1800, 1090, 710, 10, 71])
    expect(resumoDosLimites({ Lazer: 300 }, doMes, '2026-11', '2026-12-22')!.porDia).toBeNull()
    expect(resumoDosLimites({}, doMes, '2026-12', '2026-12-22')).toBeNull()
  })

  it('sugere a média dos meses anteriores', () => {
    const todos = [lanc({ data: '2026-11-03', valor: 23450 }), lanc({ data: '2026-10-03', valor: 10000 })]
    expect(sugestaoDeLimite(todos, '2026-12', 'Mercado')).toBe(17000)
    expect(sugestaoDeLimite(todos, '2026-12', 'Lazer')).toBeNull()
  })
})

describe('contas que se repetem', () => {
  const todos = [
    ...['10', '11', '12'].map((m) => lanc({ nome: 'Netflix', valor: 5590, data: `2026-${m}-12` })),
    ...['10', '11', '12'].flatMap((m) => [lanc({ nome: 'Ifood', data: `2026-${m}-01` }), lanc({ nome: 'Ifood', data: `2026-${m}-02` })]),
    ...['10', '11', '12'].map((m, i) => lanc({ nome: 'Energia', valor: [10000, 20000, 10500][i], data: `2026-${m}-20` })),
    lanc({ nome: 'Aluguel', valor: 180000, fixoId: 'f', data: '2026-12-10' }),
  ]

  it('acha assinaturas sem confundir com compras frequentes ou valores muito diferentes', () => {
    expect([...gastosRepetidos(todos, '2026-12')]).toEqual(['netflix'])
    expect(partesDosGastos(todos, '2026-12')).toEqual({ fixos: 180000, repetidos: 5590, variaveis: 2000 + 10500 })
  })
})

describe('previsão do fim do mês', () => {
  const livro = livroCom({
    inicial: { caixa: 100000, investido: 0 },
    lancamentos: [lanc({ data: '2026-12-05', valor: 10000 })],
    fixos: [
      { id: 'a', tipo: 'gasto', nome: 'Aluguel', valor: 50000, categoria: 'Moradia', observacao: '', dia: 25, ultimoMes: '2026-11' },
      { id: 's', tipo: 'ganho', nome: 'Bônus', valor: 20000, categoria: 'Salário', observacao: '', dia: 28, ultimoMes: '2026-11' },
      { id: 'j', tipo: 'gasto', nome: 'Já caiu', valor: 999, categoria: 'Moradia', observacao: '', dia: 5, ultimoMes: '2026-12' },
    ],
  })

  it('soma os fixos que faltam e o ritmo dos gastos variáveis', () => {
    const p = previsaoDoMes(livro, '2026-12-10')
    // 10.000 em 10 dias = 1.000 por dia, por mais 21 dias.
    expect(p).toMatchObject({ caixaHoje: 90000, aReceber: 20000, aPagar: 50000, variaveisEsperados: 21000, base: 'ritmo', fim: '2026-12-31' })
    expect(p.caixaPrevisto).toBe(90000 + 20000 - 50000 - 21000)
  })

  it('com limites, usa o que falta gastar deles', () => {
    const p = previsaoDoMes({ ...livro, limites: { Mercado: 30000 } }, '2026-12-10')
    expect([p.base, p.variaveisEsperados]).toEqual(['limites', 20000])
  })
})

describe('parcelas', () => {
  it('lê os formatos comuns', () => {
    expect(lerParcela('Loja X - Parcela 3/10')).toEqual({ nome: 'Loja X', atual: 3, total: 10 })
    expect(lerParcela('Loja Y parcela 2 de 4')).toEqual({ nome: 'Loja Y', atual: 2, total: 4 })
    expect(lerParcela('Loja Z 01/03')).toEqual({ nome: 'Loja Z', atual: 1, total: 3 })
    expect(lerParcela('Compra 1/1')).toBeNull()
    expect(lerParcela('Mercado')).toBeNull()
  })

  it('acompanha a parcela mais recente e o que falta', () => {
    const todos = [
      lanc({ nome: 'Loja X - Parcela 2/5', valor: 1000, data: '2026-11-10' }),
      lanc({ nome: 'Loja X - Parcela 3/5', valor: 1000, data: '2026-12-10' }),
      lanc({ nome: 'Loja W - Parcela 4/4', valor: 500, data: '2026-12-02' }),
    ]
    const abertos = parcelamentosEmAberto(todos, '2026-12')
    expect(abertos).toEqual([
      { nome: 'Loja X', valorDaParcela: 1000, parcelaAtual: 3, totalDeParcelas: 5, falta: 2000, terminaEm: '2027-02' },
    ])
    expect(parcelasPorMes(abertos, '2026-12', 3)).toEqual([
      { mes: '2027-01', valor: 1000 }, { mes: '2027-02', valor: 1000 }, { mes: '2027-03', valor: 0 },
    ])
    // Olhando novembro, a parcela de dezembro ainda não existia.
    expect(parcelamentosEmAberto(todos, '2026-11')[0]).toMatchObject({ parcelaAtual: 2, falta: 3000 })
  })
})

describe('metas', () => {
  const meta = {
    id: 'm', nome: 'Reserva', alvo: 100000, prazo: '2027-03', categoria: 'Caixinha', guardadoAntes: 20000, criadaEm: '2026-11-01',
  }
  const lancamentos = [
    lanc({ tipo: 'investimento', categoria: 'Caixinha', valor: 30000, data: '2026-11-05' }),
    lanc({ tipo: 'resgate', categoria: 'Caixinha', valor: 10000, data: '2026-12-01' }),
    lanc({ tipo: 'investimento', categoria: 'Caixinha', valor: 99999, data: '2026-10-05' }),
    lanc({ tipo: 'investimento', categoria: 'Ações', valor: 99999, data: '2026-11-05' }),
  ]

  it('conta só a categoria da meta desde a criação', () => {
    expect(progressoDaMeta(meta, lancamentos, '2026-12-20')).toEqual({
      guardado: 40000, falta: 60000, porcentagem: 40, mesesRestantes: 4, porMes: 15000, alcancada: false, atrasada: false,
    })
    expect(progressoDaMeta(meta, lancamentos, '2027-04-01')).toMatchObject({ mesesRestantes: 0, porMes: null, atrasada: true })
    expect(progressoDaMeta({ ...meta, alvo: 40000 }, lancamentos, '2026-12-20')).toMatchObject({ alcancada: true, porcentagem: 100 })
  })
})
