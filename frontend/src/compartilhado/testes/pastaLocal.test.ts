import { describe, expect, it, vi } from 'vitest'

/** Pasta em memória, com só o que o sistema usa da File System Access API. */
function pastaFalsa(arquivos: Record<string, string> = {}) {
  let relogio = 1
  const datas: Record<string, number> = {}
  const pasta = {
    name: 'Dados',
    arquivos,
    async getFileHandle(nome: string, opcoes?: { create?: boolean }) {
      if (!(nome in arquivos) && !opcoes?.create) throw new DOMException('', 'NotFoundError')
      return {
        async getFile() {
          return { text: async () => arquivos[nome] ?? '', lastModified: datas[nome] ?? 0 }
        },
        async createWritable() {
          let texto = ''
          return {
            write: async (parte: string) => void (texto += parte),
            close: async () => {
              arquivos[nome] = texto
              datas[nome] = ++relogio
            },
          }
        },
      }
    },
  }
  return pasta as typeof pasta & FileSystemDirectoryHandle
}

const valido = (v: unknown) => (typeof v === 'object' && v !== null && 'itens' in v ? (v as { itens: string[] }) : null)

/** Cada teste com o módulo novo, já que ele guarda o estado da pasta. */
async function carregar() {
  vi.resetModules()
  const pastaLocal = await import('../infraestrutura/pastaLocal')
  const { criarRepositorioPasta } = await import('../infraestrutura/criarRepositorioPasta')
  const { criarStore } = await import('../funcionalidades/criarStore')
  const store = criarStore(criarRepositorioPasta('teste', { itens: [] as string[] }, valido))
  return { ...pastaLocal, store }
}

const lerJson = (texto: string | undefined) => JSON.parse(texto ?? 'null')

describe('pasta local', () => {
  it('cria o arquivo numa pasta vazia, no formato do backup', async () => {
    const { abrirPasta } = await carregar()
    const pasta = pastaFalsa()
    await abrirPasta(pasta)
    await vi.waitFor(() => expect(pasta.arquivos['controls-life.json']).toBeDefined())
    expect(lerJson(pasta.arquivos['controls-life.json'])).toMatchObject({
      app: 'controls-life',
      versao: 1,
      modulos: {},
    })
  })

  it('abre os dados que já estão na pasta', async () => {
    const { abrirPasta, store } = await carregar()
    const pasta = pastaFalsa({
      'controls-life.json': JSON.stringify({ app: 'controls-life', versao: 1, criadoEm: '', modulos: { teste: { itens: ['a'] } } }),
    })
    await abrirPasta(pasta)
    expect(store.obter()).toEqual({ itens: ['a'] })
  })

  it('grava cada alteração no arquivo, mantendo os outros módulos', async () => {
    const { abrirPasta, store } = await carregar()
    const pasta = pastaFalsa({
      'controls-life.json': JSON.stringify({ app: 'controls-life', versao: 1, criadoEm: '', modulos: { outro: { x: 1 } } }),
    })
    await abrirPasta(pasta)
    store.atualizar({ itens: ['a'] })
    store.atualizar({ itens: ['a', 'b'] })
    await vi.waitFor(() =>
      expect(lerJson(pasta.arquivos['controls-life.json']).modulos).toEqual({
        outro: { x: 1 },
        teste: { itens: ['a', 'b'] },
      }),
    )
  })

  it('guarda uma cópia de um arquivo danificado antes de começar do zero', async () => {
    const { abrirPasta, store } = await carregar()
    const pasta = pastaFalsa({ 'controls-life.json': '{ quebrado' })
    await abrirPasta(pasta)
    expect(store.obter()).toEqual({ itens: [] })
    const copia = Object.keys(pasta.arquivos).find((nome) => nome.startsWith('controls-life.danificado-'))
    expect(copia && pasta.arquivos[copia]).toBe('{ quebrado')
  })

  it('guarda uma cópia quando só um módulo está danificado', async () => {
    const { abrirPasta, store } = await carregar()
    const texto = JSON.stringify({ app: 'controls-life', versao: 1, criadoEm: '', modulos: { teste: 'ruim' } })
    const pasta = pastaFalsa({ 'controls-life.json': texto })
    await abrirPasta(pasta)
    expect(store.obter()).toEqual({ itens: [] })
    await vi.waitFor(() =>
      expect(Object.values(pasta.arquivos).filter((t) => t === texto)).toHaveLength(2),
    )
  })
})
