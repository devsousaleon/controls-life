import { describe, expect, it } from 'vitest'
import type { Repositorio } from '../../../compartilhado/funcionalidades/criarStore'
import { formatarHorario } from '../../../compartilhado/funcionalidades/tempo'
import { calcularAviso } from '../dominio/aviso'
import { minutosTrabalhados, planoDoDia, preverHorarios, turnoAtual } from '../dominio/jornada'
import { calcularBanco, diasSemSaida, listarMes, resumir, resumirSemana } from '../dominio/resumo'
import {
  DADOS_INICIAIS,
  INICIO,
  SEMANA_PADRAO,
  type DadosPonto,
  type DiaDePonto,
  type PlanoDoDia,
} from '../dominio/tipos'
import { criarPontoStore } from '../funcionalidades/criarPontoStore'
import { gerarCsv } from '../funcionalidades/exportarCsv'
import { gerarPdf } from '../funcionalidades/exportarPdf'
import { lerSaldo } from '../validacao/lerSaldo'
import { validarDados } from '../validacao/validarDados'
import { validarDia, type FormularioDia } from '../validacao/validarDia'
import { validarJornada } from '../validacao/validarJornada'

const h = (horas: number, minutos = 0) => horas * 60 + minutos
const PLANO: PlanoDoDia = { ativo: true, entrada: h(8), trabalho: h(8), almoco: h(2) }
const horarios = (dia: DiaDePonto, plano = PLANO) =>
  Object.values(preverHorarios(dia, plano)).map(formatarHorario)
/** Quarta-feira. */
const HOJE = '2026-12-16'
const COMPLETO = { entrada: h(8), almoco: h(12), volta: h(14), saida: h(18) }

function criarStore(iniciais: Partial<DadosPonto> = {}) {
  let dados: DadosPonto = { ...DADOS_INICIAIS, ...iniciais }
  const repositorio: Repositorio<DadosPonto> = {
    carregar: () => dados,
    salvar: (d) => void (dados = d),
    observar: () => () => {},
  }
  return { store: criarPontoStore(repositorio), dia: (data = HOJE) => dados.dias[data] }
}

describe('previsão dos horários', () => {
  it('entrada às 08:02 prevê 12:02, 14:02 e 18:02', () => {
    expect(horarios({ entrada: h(8, 2) })).toEqual(['08:02', '12:02', '14:02', '18:02'])
  })

  it('a saída compensa o almoço adiantado ou atrasado e as pausas', () => {
    expect(horarios({ entrada: h(8, 2), almoco: h(11, 32), volta: h(13, 30) })[3]).toBe('18:00')
    expect(horarios({ entrada: h(8), almoco: h(12, 7) })).toEqual(['08:00', '12:07', '14:07', '18:00'])
    const pausas = [{ inicio: h(9), fim: h(9, 15) }, { inicio: h(16), fim: h(16, 10) }]
    expect(horarios({ entrada: h(8), pausas: pausas.slice(0, 1) })).toEqual(['08:00', '12:15', '14:15', '18:15'])
    expect(horarios({ entrada: h(8), almoco: h(12), volta: h(14), pausas })[3]).toBe('18:25')
  })

  it('segue a jornada do dia, com ou sem almoço, e não prevê em dia sem meta', () => {
    expect(horarios({ entrada: h(8) }, { ...PLANO, trabalho: h(7), almoco: h(1) })).toEqual(['08:00', '11:30', '12:30', '16:00'])
    expect(horarios({ entrada: h(8) }, { ...PLANO, trabalho: h(4), almoco: 0 })).toEqual(['08:00', '12:00'])
    expect(horarios({ entrada: h(8) }, { ...PLANO, ativo: false })).toEqual(['08:00'])
    expect(horarios({ entrada: h(8), tipo: 'feriado' })).toEqual(['08:00'])
  })

  it('não conta o almoço nem as pausas como trabalho', () => {
    const dia = { entrada: h(8), almoco: h(12), volta: h(14) }
    expect(minutosTrabalhados(dia, h(15))).toBe(h(5))
    expect(minutosTrabalhados({ entrada: h(8), almoco: h(12) }, h(13))).toBe(h(4))
    expect(minutosTrabalhados(dia)).toBe(h(4))
    expect(minutosTrabalhados({ ...COMPLETO, pausas: [{ inicio: h(9), fim: h(9, 20) }] })).toBe(h(7, 40))
    expect(minutosTrabalhados({ ...dia, pausas: [{ inicio: h(15) }] }, h(16))).toBe(h(5))
    expect(minutosTrabalhados({ entrada: h(8), saida: h(12) })).toBe(h(4))
  })
})

describe('turno que passa da meia-noite', () => {
  const de = (dias: DadosPonto['dias'], minutos: number) =>
    turnoAtual({ dias, jornadas: DADOS_INICIAIS.jornadas }, { dia: HOJE, minutos })

  it('continua no dia da entrada até bem depois da saída prevista', () => {
    const dias = { '2026-12-15': { entrada: h(22) } }
    expect(de(dias, h(3))).toMatchObject({ data: '2026-12-15', minutos: h(27) })
    expect(de(dias, h(11)).data).toBe('2026-12-15')
    expect(de(dias, h(12)).data).toBe(HOJE)
  })

  it('uma saída esquecida ontem não prende o dia de hoje', () => {
    const dias = { '2026-12-15': { entrada: h(8), almoco: h(12), volta: h(14) } }
    expect(de(dias, h(1)).data).toBe('2026-12-15')
    expect(de(dias, h(7, 50)).data).toBe(HOJE)
    expect(diasSemSaida(dias, HOJE)).toEqual(['2026-12-15'])
  })

  it('registra a saída no dia da entrada e soma as horas', () => {
    const { store, dia } = criarStore({ dias: { '2026-12-15': { entrada: h(20), almoco: h(23), volta: h(23, 30) } } })
    expect(store.registrar({ dia: HOJE, minutos: h(4, 30) })).toBe('saida')
    expect(minutosTrabalhados(dia('2026-12-15')!)).toBe(h(8))
    expect(dia()).toBeUndefined()
  })
})

describe('avisos', () => {
  const contexto = {
    data: HOJE,
    dia: { entrada: h(8, 2) } as DiaDePonto,
    plano: PLANO,
    preferencias: DADOS_INICIAIS.preferencias,
    adiamento: null,
  }
  const tipo = (agora: number, extra = {}) => calcularAviso({ ...contexto, ...extra, agora })?.tipo

  it('avisa antes, com a antecedência escolhida, e na hora', () => {
    expect(tipo(h(11, 56))).toBeUndefined()
    expect(tipo(h(11, 57))).toBe('antes')
    expect(tipo(h(12, 1))).toBe('antes')
    expect(tipo(h(12, 2))).toBe('hora')
    expect(tipo(h(13))).toBe('hora')
    expect(tipo(h(11, 47), { preferencias: { ...contexto.preferencias, antecedencia: 15 } })).toBe('antes')
  })

  it('respeita o adiamento e dispara de novo com outro id', () => {
    const primeiro = calcularAviso({ ...contexto, agora: h(12, 2) })!
    const adiamento = { chave: primeiro.chave, ate: h(12, 7) }
    expect(tipo(h(12, 6), { adiamento })).toBeUndefined()
    expect(calcularAviso({ ...contexto, adiamento, agora: h(12, 7) })?.id).not.toBe(primeiro.id)
  })

  it('não avisa sem motivo', () => {
    expect(tipo(h(12), { dia: {} })).toBeUndefined()
    expect(tipo(h(19), { dia: COMPLETO })).toBeUndefined()
    expect(tipo(h(12, 2), { dia: { entrada: h(8), pausas: [{ inicio: h(11) }] } })).toBeUndefined()
    const desligado = { ...contexto.preferencias, naHora: false, antes: false }
    expect(tipo(h(12, 2), { preferencias: desligado })).toBeUndefined()
  })

  it('lembra da entrada só em dia de trabalho e por algumas horas', () => {
    const base = { dia: {}, preferencias: { ...contexto.preferencias, entrada: true } }
    expect(tipo(h(8), base)).toBe('hora')
    expect(tipo(h(12), base)).toBeUndefined()
    expect(tipo(h(8), { ...base, plano: { ...PLANO, ativo: false } })).toBeUndefined()
    expect(tipo(h(8), { ...base, dia: { tipo: 'feriado' } })).toBeUndefined()
  })
})

describe('formulário do dia', () => {
  const agora = { dia: HOJE, minutos: h(15) }
  const validar = (
    data: string,
    [entrada = '', almoco = '', volta = '', saida = '']: string[] = [],
    extra: Partial<FormularioDia> = {},
    anterior?: DiaDePonto,
  ) =>
    validarDia(
      { data, tipo: 'trabalho', horarios: { entrada, almoco, volta, saida }, pausas: [], viraNoite: false, observacao: '', ...extra },
      agora,
      anterior,
    )
  const campos = (r: ReturnType<typeof validar>) => (r.ok ? [] : Object.keys(r.erros))
  const ONTEM = '2026-12-15'

  it('aceita dia completo, parcial ou sem almoço, e marca o que foi digitado', () => {
    expect(validar(ONTEM, ['08:00', '12:00', '14:00', '18:00']).ok).toBe(true)
    expect(validar(HOJE, ['08:02'])).toEqual({ ok: true, dia: { entrada: h(8, 2), manuais: ['entrada'] } })
    expect(validar(ONTEM, ['08:00', '', '', '12:00']).ok).toBe(true)
    expect(validar(HOJE, ['08:00', '12:00'], {}, { entrada: h(8) })).toMatchObject({ dia: { manuais: ['almoco'] } })
  })

  it('aponta o campo com problema', () => {
    expect(campos(validar(HOJE))).toEqual(['entrada'])
    expect(campos(validar('2026-12-17', ['08:00']))).toEqual(['data'])
    expect(campos(validar(HOJE, ['08:00', '07:00']))).toEqual(['almoco'])
    expect(campos(validar(HOJE, ['08:00', '', '14:00']))).toEqual(['almoco'])
    expect(campos(validar(ONTEM, ['08:00', '12:00', '', '18:00']))).toEqual(['volta'])
    expect(campos(validar(HOJE, ['08:00', '12:00', '14:00', '18:00']))).toEqual(['saida'])
  })

  it('só passa da meia-noite quando a pessoa diz', () => {
    const noite = ['22:00', '', '', '05:00']
    expect(campos(validar(ONTEM, noite))).toEqual(['saida'])
    expect(validar(ONTEM, noite, { viraNoite: true })).toMatchObject({ ok: true, dia: { saida: h(29) } })
    expect(campos(validar(HOJE, ['14:00', '', '', '05:00'], { viraNoite: true }))).toEqual(['saida'])
  })

  it('confere as pausas', () => {
    const com = (inicio: string, fim: string) =>
      validar(ONTEM, ['08:00', '12:00', '14:00', '18:15'], { pausas: [{ inicio, fim }] })
    expect(com('16:00', '16:15').ok).toBe(true)
    for (const [de, ate] of [['12:30', '13:00'], ['11:50', '12:10'], ['16:15', '16:00'], ['', '16:00']]) {
      expect(campos(com(de!, ate!)), `${de}-${ate}`).toEqual(['pausas'])
    }
  })

  it('aceita feriado no futuro, mas não falta', () => {
    expect(validar('2026-12-25', [], { tipo: 'feriado' })).toEqual({ ok: true, dia: { tipo: 'feriado' } })
    expect(campos(validar('2026-12-25', [], { tipo: 'falta' }))).toEqual(['data'])
    expect(validar(ONTEM, ['08:00'], { tipo: 'falta' })).toEqual({ ok: true, dia: { tipo: 'falta' } })
  })

  it('lê saldos e jornadas digitados', () => {
    expect(['10:30', '10h30', '-2h', '−1h05', '8', '0'].map(lerSaldo)).toEqual([630, 630, -120, -65, 480, 0])
    expect(['', 'x', '1:75', '1,5'].map(lerSaldo)).toEqual([null, null, null, null])
    const plano = { ativo: true, entrada: '08:00', trabalho: '7h30', almoco: '0h' }
    expect(validarJornada(HOJE, Array(7).fill(plano)).ok).toBe(true)
    expect(validarJornada(HOJE, Array(7).fill({ ...plano, trabalho: '0h' })).ok).toBe(false)
    expect(validarJornada(HOJE, Array(7).fill({ ...plano, almoco: '-1h' })).ok).toBe(false)
    expect(validarJornada('', Array(7).fill(plano)).ok).toBe(false)
  })
})

describe('dados salvos', () => {
  it('recusa dados corrompidos do armazenamento', () => {
    const ler = (dia: unknown) => validarDados({ dias: { [HOJE]: dia } })?.dias[HOJE] ?? null
    expect(validarDados(null)).toBeNull()
    for (const dia of [{}, { entrada: 'x' }, { entrada: h(9), almoco: h(8) }, { tipo: 'outro' }, { tipo: 'falta', entrada: 480 },
      { entrada: h(8), saida: h(33) }, { ...COMPLETO, pausas: [{ inicio: h(13), fim: h(13, 5) }] }]) {
      expect(ler(dia), JSON.stringify(dia)).toBeNull()
    }
    for (const dia of [{ entrada: 480 }, { entrada: 480, saida: 720 }, { entrada: h(22), saida: h(29) }, { tipo: 'ferias' },
      { ...COMPLETO, pausas: [{ inicio: h(9), fim: h(9, 5) }], observacao: 'x', manuais: ['saida'] }]) {
      expect(ler(dia)).toEqual(dia)
    }
    expect(validarDados({ dias: {}, jornadas: [] })).toBeNull()
    expect(validarDados({ dias: {}, banco: { inicial: 'x', compensacoes: [] } })).toBeNull()
  })

  it('um save antigo mantém os saldos que tinha, até no sábado', () => {
    const dados = validarDados({ dias: { '2026-12-12': { ...COMPLETO, saida: h(18, 10) } }, preferencias: { naHora: false, antes: true } })!
    expect(calcularBanco(dados, '2026-12').saldo).toBe(10)
    expect(planoDoDia(dados.jornadas, '2026-12-19').ativo).toBe(false)
    expect(dados.preferencias).toEqual({ ...DADOS_INICIAIS.preferencias, naHora: false })
    expect(validarDados(JSON.parse(JSON.stringify(dados)))).toEqual(dados)
  })
})

describe('registro', () => {
  it('bate as quatro etapas em ordem e ignora clique repetido no mesmo minuto', () => {
    const { store, dia } = criarStore()
    const bater = (minutos: number) => store.registrar({ dia: HOJE, minutos })
    expect([h(8), h(8), h(12), h(14), h(18), h(19)].map(bater)).toEqual([
      'entrada', null, 'almoco', 'volta', 'saida', null,
    ])
    expect(dia()).toEqual(COMPLETO)
  })

  it('começa e termina pausas só durante o trabalho', () => {
    const { store, dia } = criarStore()
    const pausar = (minutos: number) => store.alternarPausa({ dia: HOJE, minutos })
    expect(pausar(h(7))).toBeNull()
    store.registrar({ dia: HOJE, minutos: h(8) })
    expect([h(9), h(9), h(9, 10)].map(pausar)).toEqual(['inicio', null, 'fim'])
    store.registrar({ dia: HOJE, minutos: h(12) })
    expect(pausar(h(12, 30))).toBeNull()
    expect(dia()?.pausas).toEqual([{ inicio: h(9), fim: h(9, 10) }])
  })

  it('sai direto quando não há almoço, e quem marcou falta pode vir', () => {
    const { store, dia } = criarStore({ dias: { [HOJE]: { tipo: 'falta' } } })
    expect(store.registrar({ dia: HOJE, minutos: h(8) })).toBe('entrada')
    expect(store.registrar({ dia: HOJE, minutos: h(12) }, true)).toBe('saida')
    expect(dia()).toEqual({ entrada: h(8), saida: h(12) })
  })

  it('uma jornada nova não muda o passado e substitui as seguintes', () => {
    const { store } = criarStore()
    const semana = SEMANA_PADRAO.map((p) => ({ ...p, trabalho: h(6) }))
    store.salvarJornada({ desde: '2026-12-20', semana: SEMANA_PADRAO })
    store.salvarJornada({ desde: HOJE, semana })
    const { jornadas } = store.obter()
    expect(jornadas.map((j) => j.desde)).toEqual([INICIO, HOJE])
    expect(planoDoDia(jornadas, '2026-12-15').trabalho).toBe(h(8))
    expect(planoDoDia(jornadas, '2026-12-21').trabalho).toBe(h(6))
  })
})

describe('histórico e banco', () => {
  const dias: DadosPonto['dias'] = {
    '2026-11-30': { ...COMPLETO, saida: h(19) },
    '2026-12-10': { tipo: 'falta' },
    '2026-12-11': { tipo: 'feriado' },
    '2026-12-12': { entrada: h(8), saida: h(10) },
    '2026-12-14': { entrada: h(8), almoco: h(12) },
    '2026-12-15': { ...COMPLETO, saida: h(18, 10), observacao: '=a;"b"' },
  }
  const dados = {
    dias,
    jornadas: DADOS_INICIAIS.jornadas,
    banco: { inicial: h(5), compensacoes: [{ id: 'a', data: '2026-12-01', minutos: h(2), tipo: 'paga' as const }] },
  }
  const hoje = { dia: HOJE, minutos: h(9) }
  const linhas = listarMes(dados, '2026-12', hoje)

  it('desconta a falta, ignora o feriado e soma o sábado como extra', () => {
    expect(linhas.map((l) => l.saldo)).toEqual([-h(8), 0, h(2), null, 10])
    expect(resumir(linhas)).toEqual({ total: h(14, 10), diasCompletos: 2, saldo: -h(5, 50), media: h(5, 5) })
  })

  it('um atestado no meio do dia não gera saldo', () => {
    const parcial = { ...dados, dias: { [HOJE]: { entrada: h(8), saida: h(11), tipo: 'atestado' as const } } }
    expect(listarMes(parcial, '2026-12', hoje)[0]?.saldo).toBe(0)
  })

  it('acumula o banco mês a mês', () => {
    expect(calcularBanco(dados, '2026-11')).toEqual({ anterior: h(5), saldo: h(1), compensado: 0, total: h(6) })
    expect(calcularBanco(dados, '2026-12')).toEqual({ anterior: h(6), saldo: -h(5, 50), compensado: h(2), total: -h(1, 50) })
  })

  it('resume a semana sem o fim de semana vazio', () => {
    const semana = resumirSemana(dados, hoje)
    expect(semana.linhas).toHaveLength(5)
    expect(semana).toMatchObject({ meta: h(40), total: h(12, 10) })
  })

  it('exporta o CSV sem deixar o texto quebrar as colunas ou virar fórmula', () => {
    expect(gerarCsv(linhas).split('\r\n')[5]).toBe(
      `15/12/2026;Trabalho;08:00;12:00;14:00;18:10;;8h10;+0h10;"'=a;""b"""`,
    )
  })

  it('gera um PDF com a tabela de posições correta e só ASCII', () => {
    const pdf = gerarPdf(linhas, '2026-12', -110)
    expect(/^[\x00-\x7f]*$/.test(pdf)).toBe(true)
    const posicoes = [...pdf.matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]))
    posicoes.forEach((p, i) => expect(pdf.slice(p).startsWith(`${i + 1} 0 obj`)).toBe(true))
    expect(pdf.slice(Number(/startxref\n(\d+)/.exec(pdf)![1])).startsWith('xref')).toBe(true)
  })
})
