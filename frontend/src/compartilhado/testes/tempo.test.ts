import { describe, expect, it } from 'vitest'
import { interpretarDia, interpretarHorario, nomeDoDia } from '../funcionalidades/tempo'

describe('horário digitado', () => {
  it.each([
    ['7', '07:00'],
    ['730', '07:30'],
    ['1815', '18:15'],
    ['7:05', '07:05'],
    ['7h30', '07:30'],
    ['18h', '18:00'],
    ['', ''],
  ])('entende "%s"', (texto, esperado) => expect(interpretarHorario(texto)).toBe(esperado))

  it.each(['25:00', '7:75', '99', 'abc'])('devolve "%s" como foi digitado', (texto) =>
    expect(interpretarHorario(texto)).toBe(texto),
  )
})

describe('dia digitado', () => {
  it('lê o formato brasileiro', () => {
    expect(interpretarDia('27/12/2026')).toBe('2026-12-27')
    expect(interpretarDia('5/1/27')).toBe('2027-01-05')
  })
  it('recusa datas que não existem ou incompletas', () => {
    expect(interpretarDia('31/02/2026')).toBeNull()
    expect(interpretarDia('27/12')).toBeNull()
  })
})

describe('nome do dia', () => {
  const hoje = '2026-12-31'
  it('usa hoje, amanhã e ontem', () => {
    expect(nomeDoDia(hoje, hoje)).toBe('Hoje')
    expect(nomeDoDia('2027-01-01', hoje)).toBe('Amanhã')
    expect(nomeDoDia('2026-12-30', hoje)).toBe('Ontem')
  })
  it('só mostra o ano quando é outro', () => {
    expect(nomeDoDia('2026-12-28', hoje)).toMatch(/^Seg, 28 de dez$/)
    expect(nomeDoDia('2027-01-04', hoje)).toContain('2027')
  })
})
