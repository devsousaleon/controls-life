import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { criarStore } from '../funcionalidades/criarStore'
import { tentarSalvar } from '../funcionalidades/tentarSalvar'
import { listarChavesDeCopias, removerCopias } from '../infraestrutura/copiasCorrompidas'
import { criarRepositorioLocal } from '../infraestrutura/criarRepositorioLocal'

const CHAVE = 'controls-life:teste'
const COPIA = `${CHAVE}:corrompido`
const VAZIO = { n: 0 }
const validar = (v: unknown) => (typeof (v as typeof VAZIO)?.n === 'number' ? (v as typeof VAZIO) : null)
const repositorio = () => criarRepositorioLocal(CHAVE, VAZIO, validar)

let guardados: Map<string, string>
let limite: number

beforeEach(() => {
  guardados = new Map()
  limite = Infinity
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('localStorage', {
    get length() {
      return guardados.size
    },
    key: (i: number) => [...guardados.keys()][i] ?? null,
    getItem: (chave: string) => guardados.get(chave) ?? null,
    removeItem: (chave: string) => void guardados.delete(chave),
    setItem(chave: string, texto: string) {
      const outros = [...guardados].filter(([c]) => c !== chave).reduce((soma, [, t]) => soma + t.length, 0)
      if (outros + texto.length > limite) throw new DOMException('cheio', 'QuotaExceededError')
      guardados.set(chave, texto)
    },
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('dados que não puderam ser lidos', () => {
  it('ficam onde estão se não der para guardar a cópia', () => {
    guardados.set(CHAVE, 'ruim')
    limite = 4
    expect(repositorio().carregar()).toBe(VAZIO)
    expect([...guardados]).toEqual([[CHAVE, 'ruim']])
  })

  it('viram uma cópia', () => {
    guardados.set(CHAVE, 'ruim')
    expect(repositorio().carregar()).toBe(VAZIO)
    expect([...guardados]).toEqual([[COPIA, 'ruim']])
  })

  it('uma cópia não substitui outra diferente nem repete uma igual', () => {
    for (const texto of ['ruim 1', 'ruim 2', 'ruim 1']) {
      guardados.set(CHAVE, texto)
      repositorio().carregar()
    }
    expect([...guardados]).toEqual([[COPIA, 'ruim 1'], [`${COPIA}:2`, 'ruim 2']])
  })

  it('remover leva só as cópias, e dá para desfazer', () => {
    guardados.set(CHAVE, '{"n":1}').set(COPIA, 'ruim').set('outro-app:x:corrompido', 'y')
    const desfazer = removerCopias()
    expect([...guardados.keys()]).toEqual([CHAVE, 'outro-app:x:corrompido'])
    desfazer()
    expect(listarChavesDeCopias()).toEqual([COPIA])
    expect(guardados.get(COPIA)).toBe('ruim')
  })
})

describe('programa desktop', () => {
  it('usa os arquivos do programa em vez do navegador', () => {
    const arquivos = new Map<string, string>()
    vi.stubGlobal('controlsLife', {
      armazenamento: {
        chaves: () => [...arquivos.keys()],
        ler: (chave: string) => arquivos.get(chave) ?? null,
        gravar: (chave: string, texto: string) => void arquivos.set(chave, texto),
        remover: (chave: string) => void arquivos.delete(chave),
      },
    })
    repositorio().salvar({ n: 3 })
    expect(repositorio().carregar()).toEqual({ n: 3 })
    expect([arquivos.size, guardados.size]).toEqual([1, 0])
  })
})

describe('armazenamento cheio', () => {
  it('avisa em vez de quebrar e mantém os dados como estavam', () => {
    const store = criarStore(repositorio())
    limite = 0
    expect(tentarSalvar(() => store.atualizar({ n: 5 }))).toBe(false)
    expect(store.obter()).toEqual(VAZIO)
    limite = Infinity
    expect(tentarSalvar(() => store.atualizar({ n: 5 }))).toBe(true)
    expect(store.obter()).toEqual({ n: 5 })
  })

  it('não esconde outros erros', () => {
    expect(() => tentarSalvar(() => { throw new TypeError('bug') })).toThrow('bug')
  })
})
