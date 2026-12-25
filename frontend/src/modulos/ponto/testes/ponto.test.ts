import { describe, expect, it } from 'vitest'
import type { Repositorio } from '../../../compartilhado/funcionalidades/criarStore'
import { formatarHorario } from '../../../compartilhado/funcionalidades/tempo'
import { calcularAviso } from '../dominio/aviso'
import { minutosTrabalhados, preverHorarios } from '../dominio/jornada'
import { diasIncompletos, listarMes, resumir, saldoAcumulado } from '../dominio/resumo'
import { DADOS_INICIAIS, type DadosPonto, type DiaDePonto } from '../dominio/tipos'
import { criarPontoStore } from '../funcionalidades/criarPontoStore'
import { gerarCsv } from '../funcionalidades/exportarCsv'
import { validarDados } from '../validacao/validarDados'
import { validarDia } from '../validacao/validarDia'

const h = (horas: number, minutos = 0) => horas * 60 + minutos
const horarios = (dia: DiaDePonto) => Object.values(preverHorarios(dia)).map(formatarHorario)
const HOJE = '2026-12-16'

describe('previsão dos horários', () => {
  it('entrada às 08:02 prevê 12:02, 14:02 e 18:02', () => {
    expect(horarios({ entrada: h(8, 2) })).toEqual(['08:02', '12:02', '14:02', '18:02'])
  })

  it('recalcula a partir da última batida', () => {
    expect(horarios({ entrada: h(8), almoco: h(12, 7) })).toEqual(['08:00', '12:07', '14:07', '18:07'])
    expect(horarios({ entrada: h(8), almoco: h(12), volta: h(14, 10) })[3]).toBe('18:10')
  })

  it('não conta o almoço como trabalho', () => {
    const dia = { entrada: h(8), almoco: h(12), volta: h(14) }
    expect(minutosTrabalhados(dia, h(15))).toBe(h(5))
    expect(minutosTrabalhados({ entrada: h(8), almoco: h(12) }, h(13))).toBe(h(4))
    expect(minutosTrabalhados(dia)).toBe(h(4))
  })
})

describe('saldo acumulado e dias incompletos', () => {
  const completo = { entrada: h(8), almoco: h(12), volta: h(14), saida: h(19) }
  const dias = { '2026-11-10': completo, '2026-12-14': completo, '2026-12-15': { entrada: h(8) }, [HOJE]: { entrada: h(8) } }

  it('soma os dias completos até o mês escolhido', () => {
    expect([saldoAcumulado(dias, '2026-11'), saldoAcumulado(dias, '2026-12')]).toEqual([60, 120])
  })

  it('não aponta hoje como incompleto', () => {
    const linhas = listarMes(dias, '2026-12', { dia: HOJE, minutos: h(10) })
    expect(diasIncompletos(linhas, HOJE).map((l) => l.data)).toEqual(['2026-12-15'])
  })
})

describe('avisos', () => {
  const contexto = {
    data: HOJE,
    dia: { entrada: h(8, 2) },
    preferencias: { naHora: true, antes: true },
    adiamento: null,
  }
  const tipo = (agora: number, extra = {}) => calcularAviso({ ...contexto, ...extra, agora })?.tipo

  it('avisa 5 minutos antes e na hora', () => {
    expect(tipo(h(11, 56))).toBeUndefined()
    expect(tipo(h(11, 57))).toBe('antes')
    expect(tipo(h(12, 1))).toBe('antes')
    expect(tipo(h(12, 2))).toBe('hora')
    expect(tipo(h(13))).toBe('hora')
  })

  it('respeita o adiamento e dispara de novo com outro id', () => {
    const primeiro = calcularAviso({ ...contexto, agora: h(12, 2) })!
    const adiamento = { chave: primeiro.chave, ate: h(12, 7) }
    expect(tipo(h(12, 6), { adiamento })).toBeUndefined()
    expect(calcularAviso({ ...contexto, adiamento, agora: h(12, 7) })?.id).not.toBe(primeiro.id)
  })

  it('não avisa sem entrada, com a jornada encerrada ou com o aviso desligado', () => {
    const completo = { entrada: h(8), almoco: h(12), volta: h(14), saida: h(18) }
    expect(tipo(h(12), { dia: {} })).toBeUndefined()
    expect(tipo(h(19), { dia: completo })).toBeUndefined()
    expect(tipo(h(12, 2), { preferencias: { naHora: false, antes: false } })).toBeUndefined()
  })
})

describe('validação', () => {
  const agora = { dia: HOJE, minutos: h(15) }
  const validar = (data: string, entrada = '', almoco = '', volta = '', saida = '') =>
    validarDia({ data, horarios: { entrada, almoco, volta, saida } }, agora)

  it('aceita um dia completo ou parcial', () => {
    expect(validar('2026-12-15', '08:00', '12:00', '14:00', '18:00').ok).toBe(true)
    expect(validar(HOJE, '08:02')).toEqual({ ok: true, dia: { entrada: h(8, 2) } })
  })

  it('aponta o campo com problema', () => {
    const campos = (r: ReturnType<typeof validar>) => (r.ok ? [] : Object.keys(r.erros))
    expect(campos(validar(HOJE))).toEqual(['entrada'])
    expect(campos(validar('2026-12-17', '08:00'))).toEqual(['data'])
    expect(campos(validar(HOJE, '08:00', '07:00'))).toEqual(['almoco'])
    expect(campos(validar(HOJE, '08:00', '', '14:00'))).toEqual(['almoco'])
    expect(campos(validar(HOJE, '08:00', '12:00', '14:00', '18:00'))).toEqual(['saida'])
  })

  it('recusa dados corrompidos do armazenamento', () => {
    expect(validarDados(null)).toBeNull()
    expect(validarDados({ dias: { [HOJE]: { entrada: 'x' } } })).toBeNull()
    expect(validarDados({ dias: { [HOJE]: { entrada: 480 } } })?.dias[HOJE]).toEqual({ entrada: 480 })
  })
})

describe('registro e histórico', () => {
  function repositorioEmMemoria(): Repositorio<DadosPonto> {
    let dados: DadosPonto = DADOS_INICIAIS
    return { carregar: () => dados, salvar: (d) => void (dados = d), observar: () => () => {} }
  }

  it('bate as quatro etapas em ordem e ignora clique repetido no mesmo minuto', () => {
    const repositorio = repositorioEmMemoria()
    const store = criarPontoStore(repositorio)
    const bater = (minutos: number) => store.registrar({ dia: HOJE, minutos })
    expect([h(8), h(8), h(12), h(14), h(18), h(19)].map(bater)).toEqual([
      'entrada', null, 'almoco', 'volta', 'saida', null,
    ])
    expect(repositorio.carregar().dias[HOJE]).toEqual({
      entrada: h(8), almoco: h(12), volta: h(14), saida: h(18),
    })
  })

  it('calcula saldo e média só com dias completos', () => {
    const linhas = listarMes(
      {
        '2026-12-15': { entrada: h(8), almoco: h(12), volta: h(14), saida: h(18, 10) },
        '2026-12-14': { entrada: h(8), almoco: h(12) },
        '2026-11-30': { entrada: h(8), almoco: h(12) },
      },
      '2026-12',
      { dia: HOJE, minutos: h(9) },
    )
    expect(linhas.map((l) => l.saldo)).toEqual([null, 10])
    expect(resumir(linhas)).toEqual({ total: h(12, 10), diasCompletos: 1, saldo: 10, media: h(8, 10) })
    expect(gerarCsv(linhas).split('\r\n')[2]).toBe('15/12/2026;08:00;12:00;14:00;18:10;8h10;+0h10')
  })
})
