import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PluginsAndroid } from '../infraestrutura/android'
import { criarAtualizacaoAndroid, lerPublicacao, maisNova } from '../infraestrutura/atualizacaoAndroid'
import type { EstadoAtualizacao } from '../infraestrutura/programa'

const sha256 = 'a'.repeat(64)
const url = 'https://github.com/devsousaleon/controls-life/releases/download/0.3.0/ControlsLife.apk'
const publicacao = (versao: string, apk: object = {}) => ({
  tag_name: versao,
  body: '- Novidade',
  assets: [{ name: 'ControlsLife.apk', state: 'uploaded', size: 5000, digest: `sha256:${sha256}`, browser_download_url: url, ...apk }],
})

let dados: unknown
let guardado: Map<string, string>
const busca = vi.fn(async (): Promise<Response> => Response.json(dados))
const nativo = {
  baixar: vi.fn(async () => {}),
  cancelar: vi.fn(async () => {}),
  instalar: vi.fn(async () => ({ aberto: true })),
  limpar: vi.fn(async () => {}),
  addListener: vi.fn(),
}
const criar = () =>
  criarAtualizacaoAndroid({ App: { getInfo: async () => ({ version: '0.2.0' }) }, Atualizacao: nativo } as unknown as PluginsAndroid)
/** Abre como a interface e espera a primeira busca. */
async function abrir() {
  const api = criar()
  let estado: EstadoAtualizacao | undefined
  api.aoMudar((novo) => (estado = novo))
  await api.pronto()
  await vi.waitFor(() => expect(estado?.ocupado).toBe(false))
  return { api, estado: () => estado! }
}

beforeEach(() => {
  vi.clearAllMocks()
  dados = publicacao('0.3.0')
  guardado = new Map()
  vi.stubGlobal('fetch', busca)
  vi.stubGlobal('document', { addEventListener: vi.fn(), visibilityState: 'visible' })
  vi.stubGlobal('localStorage', { getItem: (c: string) => guardado.get(c) ?? null, setItem: (c: string, v: string) => guardado.set(c, v) })
})
afterEach(() => vi.unstubAllGlobals())

describe('atualização no Android', () => {
  it('compara versões e confere a publicação', () => {
    expect([maisNova('0.10.0', '0.9.9'), maisNova('0.2.0', '0.2.0'), maisNova('0.1.9', '0.2.0')]).toEqual([true, false, false])
    expect(lerPublicacao({ ...publicacao('0.3.0'), prerelease: true })).toBeNull()
    expect(lerPublicacao({ tag_name: 'v0.3.0', assets: [] })).toEqual({ versao: '0.3.0', notas: '', apk: null })
    for (const ruim of [{ digest: null }, { size: 0 }, { browser_download_url: 'https://example.com/a.apk' }]) {
      expect(() => lerPublicacao(publicacao('0.3.0', ruim))).toThrow('conferido')
    }
  })

  it('ao abrir só avisa, e baixa quando a pessoa pede', async () => {
    const { api, estado } = await abrir()
    expect(estado()).toMatchObject({ fase: 'disponivel', versao: '0.2.0', novaVersao: '0.3.0', notas: '- Novidade' })
    expect(nativo.baixar).not.toHaveBeenCalled()
    expect((await api.atualizar()).fase).toBe('pronta')
    expect(nativo.baixar).toHaveBeenCalledWith({ url, tamanho: 5000, sha256 })
    expect(nativo.instalar).toHaveBeenCalledOnce()
  })

  it('não oferece versão igual, antiga ou sem APK', async () => {
    for (dados of [publicacao('0.2.0'), publicacao('0.1.0'), { tag_name: '0.3.0', assets: [] }]) {
      expect((await abrir()).estado()).toMatchObject({ fase: 'atual', novaVersao: null })
    }
  })

  it('sem internet, abre sem mostrar erro; a pedido, explica', async () => {
    busca.mockRejectedValueOnce(new Error()).mockRejectedValueOnce(new Error())
    const { api, estado } = await abrir()
    expect(estado().fase).toBe('parado')
    expect(await api.verificar()).toMatchObject({ fase: 'erro', mensagem: expect.stringContaining('internet') })
  })

  it('sem permissão de instalar, explica e deixa tentar de novo', async () => {
    nativo.instalar.mockResolvedValueOnce({ aberto: false })
    const { api } = await abrir()
    expect(await api.atualizar()).toMatchObject({ fase: 'pronta', mensagem: expect.stringContaining('permita') })
    await api.atualizar()
    expect(nativo.instalar).toHaveBeenCalledTimes(2)
  })

  it('cancelar volta a oferecer a versão', async () => {
    let falhar = (_: Error) => {}
    nativo.baixar.mockImplementationOnce(() => new Promise((_, recusar) => (falhar = recusar)))
    const { api } = await abrir()
    const fim = api.atualizar()
    await api.cancelar()
    falhar(new Error('Não foi possível baixar.'))
    expect(await fim).toMatchObject({ fase: 'disponivel', ocupado: false })
    expect(nativo.instalar).not.toHaveBeenCalled()
  })

  it('desligada, não procura ao abrir', async () => {
    await criar().mudarAtiva(false)
    const api = criar()
    expect(await api.pronto()).toMatchObject({ ativa: false, fase: 'parado' })
    expect(busca).not.toHaveBeenCalled()
  })
})
