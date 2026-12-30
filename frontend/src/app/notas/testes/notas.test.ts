import { describe, expect, it } from 'vitest'
import { lerNotas, maisNova, NOTAS, novidadesDesde } from '../funcionalidades/notas'

describe('notas de atualização', () => {
  const notas = ['0.10.0', '0.9.0', '0.8.0'].map((versao) => ({ versao, data: '2026-12-30', grupos: [] }))
  const versoes = (vista: string | null, temDados: boolean) => novidadesDesde(vista, temDados, notas).map((n) => n.versao)

  it('mostra o que mudou desde a última versão vista', () => {
    expect(versoes('0.8.0', true)).toEqual(['0.10.0', '0.9.0'])
    expect(versoes('0.10.0', true)).toEqual([])
    // Depois de voltar para uma versão anterior.
    expect(versoes('0.11.0', true)).toEqual([])
  })

  it('sem versão vista, só quem já tem dados vê a atual', () => {
    expect(versoes(null, true)).toEqual(['0.10.0'])
    expect(versoes(null, false)).toEqual([])
  })

  it('estão completas e da mais nova à mais antiga', () => {
    NOTAS.forEach(({ versao, data, grupos }, i) => {
      expect(data).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(grupos.every(({ area, itens }) => area && itens.length > 0)).toBe(true)
      if (i > 0) expect(maisNova(NOTAS[i - 1]!.versao, versao)).toBe(true)
    })
  })

  it('lê a descrição de uma Release como texto puro', () => {
    expect(lerNotas('Resumo\r\n\r\n## Finanças\r\n- **Pagar** a `fatura`\r\n* Veja [aqui](https://example.com)\r\n## Vazio\r\n')).toEqual([
      { area: '', itens: ['Resumo'] },
      { area: 'Finanças', itens: ['Pagar a fatura', 'Veja aqui'] },
    ])
    expect(lerNotas('')).toEqual([])
  })
})
