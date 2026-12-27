import { afterEach, describe, expect, it, vi } from 'vitest'
import { fecharRetorno } from '../funcionalidades/retorno'
import { formatosDoSeletor } from '../infraestrutura/android'
import { armazenamento } from '../infraestrutura/armazenamento'
import { baixarArquivo } from '../infraestrutura/baixarArquivo'

const CHAVE = 'controls-life:ponto'

function android(salvar: (arquivo: object) => Promise<{ salvo: boolean }> = async () => ({ salvo: true })) {
  const arquivos = new Map<string, string>()
  const valor = (v: unknown) => JSON.stringify({ valor: v })
  vi.stubGlobal('controlsLifeSaves', {
    chaves: () => valor([...arquivos.keys()]),
    ler: (chave: string) => valor(arquivos.get(chave) ?? null),
    gravar(chave: string, texto: string) {
      if (texto === 'cheio') return JSON.stringify({ erro: 'Sem espaço.' })
      arquivos.set(chave, texto)
      return valor(null)
    },
    remover(chave: string) {
      arquivos.delete(chave)
      return valor(null)
    },
  })
  vi.stubGlobal('Capacitor', { Plugins: { Arquivos: { salvar } } })
}

afterEach(() => {
  vi.unstubAllGlobals()
  fecharRetorno()
})

describe('Android', () => {
  it('guarda os saves nos arquivos do app', () => {
    android()
    expect(armazenamento.ler(CHAVE)).toBeNull()
    armazenamento.gravar(CHAVE, '{"a":"ção"}')
    expect([armazenamento.chaves(), armazenamento.ler(CHAVE)]).toEqual([[CHAVE], '{"a":"ção"}'])
    armazenamento.remover(CHAVE)
    expect(armazenamento.chaves()).toEqual([])
  })

  it('uma falha ao gravar não passa despercebida', () => {
    android()
    expect(() => armazenamento.gravar(CHAVE, 'cheio')).toThrow('Sem espaço.')
  })

  it('pergunta onde salvar e diz se salvou', async () => {
    const salvar = vi.fn(async () => ({ salvo: false }))
    android(salvar)
    expect(await baixarArquivo('a.csv', 'x', 'text/csv;charset=utf-8')).toBe(false)
    expect(salvar).toHaveBeenCalledWith({ nome: 'a.csv', conteudo: 'x', tipo: 'text/csv' })
    android(async () => { throw new Error('falhou') })
    expect(await baixarArquivo('a.csv', 'x', 'text/csv')).toBe(false)
  })

  it('mostra todos os arquivos no seletor', () => {
    expect(formatosDoSeletor('.ofx')).toBe('.ofx')
    android()
    expect(formatosDoSeletor('.ofx')).toBeUndefined()
  })
})
