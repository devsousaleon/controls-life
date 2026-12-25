import { describe, expect, it } from 'vitest'
import { mascarar, VALOR_OCULTO } from '../funcionalidades/mascarar'

describe('mascarar', () => {
  const valor = 'R$ 1.234,56'

  it('mostra tudo no começo e nada no fim', () => {
    expect(mascarar(valor, 0)).toBe(valor)
    expect(mascarar(valor, 1)).toBe(VALOR_OCULTO)
  })

  it('troca os números por pontos aos poucos, sem mexer no prefixo', () => {
    expect(mascarar(valor, 0.35)).toBe('R$ ••••4,56')
    expect(mascarar(valor, 0.7)).toBe('R$ ••••••••')
    expect(mascarar(valor, 0.99)).toBe(VALOR_OCULTO)
  })
})
