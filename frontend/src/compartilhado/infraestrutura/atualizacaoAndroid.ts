import type { PluginsAndroid } from './android'
import type { EstadoAtualizacao, Programa } from './programa'

const REPOSITORIO = 'devsousaleon/controls-life'
const ARQUIVO = 'ControlsLife.apk'
const ULTIMA = `https://api.github.com/repos/${REPOSITORIO}/releases/latest`
const ARQUIVOS = `https://github.com/${REPOSITORIO}/releases/download/`
/** Preferência deste aparelho: fica fora dos saves e do backup. */
const CHAVE = 'controls-life-procurar-versao'
/** Notas maiores são cortadas: só servem para a pessoa ler antes de atualizar. */
const MAXIMO_DAS_NOTAS = 10_000
const INTERVALO = 6 * 60 * 60_000

interface Publicacao {
  versao: string
  notas: string
  apk: { url: string; tamanho: number; sha256: string } | null
}

/** Falha com um texto que pode ser mostrado à pessoa. */
class Falha extends Error {}

/** "v1.2.3" ou "1.2.3" viram "1.2.3". Qualquer outro formato é null. */
const lerVersao = (texto: unknown) =>
  (typeof texto === 'string' && /^v?((?:0|[1-9]\d{0,7})(?:\.(?:0|[1-9]\d{0,7})){2})$/.exec(texto)?.[1]) || null

export function maisNova(a: string, b: string) {
  const [x, y] = [a, b].map((versao) => versao.split('.').map(Number)) as [number[], number[]]
  const diferente = x.findIndex((numero, i) => numero !== y[i])
  return diferente >= 0 && x[diferente]! > y[diferente]!
}

/** O GitHub calcula o SHA-256 (digest) de cada arquivo anexado; é com ele que o download é conferido. */
export function lerPublicacao(dados: any): Publicacao | null {
  const versao = lerVersao(dados?.tag_name)
  if (!versao || dados.draft || dados.prerelease) return null
  const arquivo = Array.isArray(dados.assets)
    ? dados.assets.find((a: { name?: string; state?: string }) => a.name === ARQUIVO && a.state === 'uploaded')
    : null
  const notas = typeof dados.body === 'string' ? dados.body.slice(0, MAXIMO_DAS_NOTAS) : ''
  if (!arquivo) return { versao, notas, apk: null }
  const sha256 = /^sha256:([a-f0-9]{64})$/i.exec(arquivo.digest ?? '')?.[1]?.toLowerCase()
  const { size: tamanho, browser_download_url: url } = arquivo
  if (!sha256 || !Number.isSafeInteger(tamanho) || tamanho <= 0 || typeof url !== 'string' || !url.startsWith(ARQUIVOS)) {
    throw new Falha('O app publicado no GitHub não pôde ser conferido.')
  }
  return { versao, notas, apk: { url, tamanho, sha256 } }
}

/**
 * O mesmo que o programa de Windows oferece. A diferença: aqui ele só avisa. O download começa quando a pessoa
 * pede, para não gastar os dados do celular, e é o Android que confirma a instalação.
 */
export function criarAtualizacaoAndroid({ App, Atualizacao }: PluginsAndroid): Programa['atualizacao'] {
  const ouvintes = new Set<(estado: EstadoAtualizacao) => void>()
  let publicada: Publicacao['apk'] = null
  let cancelado = false
  let ultimaBusca = 0
  let estado: EstadoAtualizacao = {
    fase: 'parado',
    mensagem: '',
    versao: '',
    novaVersao: null,
    notas: '',
    baixado: 0,
    total: 0,
    instalado: true,
    ativa: localStorage.getItem(CHAVE) !== 'nao',
    verificadaEm: null,
    ocupado: false,
  }

  function mudar(mudanca: Partial<EstadoAtualizacao>) {
    estado = { ...estado, ...mudanca }
    ouvintes.forEach((ouvinte) => ouvinte(estado))
  }

  async function procurar() {
    publicada = null
    ultimaBusca = Date.now()
    mudar({ fase: 'verificando', mensagem: 'Procurando novas versões…', novaVersao: null, notas: '' })
    const versao = estado.versao || (await App.getInfo()).version
    mudar({ versao })
    let resposta: Response
    try {
      resposta = await fetch(ULTIMA, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store',
        credentials: 'omit',
        signal: AbortSignal.timeout(15_000),
      })
    } catch {
      throw new Falha('Não foi possível acessar o GitHub. Confira a internet e tente de novo.')
    }
    if (!resposta.ok && resposta.status !== 404) throw new Falha('O GitHub está indisponível no momento. Tente de novo mais tarde.')
    const publicacao = resposta.ok ? lerPublicacao(await resposta.json()) : null
    mudar({ verificadaEm: new Date().toISOString() })
    if (!publicacao || !maisNova(publicacao.versao, versao)) {
      void Atualizacao.limpar().catch(() => {})
      mudar({ fase: 'atual', mensagem: 'Você já usa a versão mais recente.' })
    } else if (!publicacao.apk) {
      mudar({ fase: 'atual', mensagem: `A versão ${publicacao.versao} foi publicada sem o app para Android.` })
    } else {
      publicada = publicacao.apk
      mudar({ fase: 'disponivel', novaVersao: publicacao.versao, notas: publicacao.notas, mensagem: `A versão ${publicacao.versao} está disponível.` })
    }
  }

  async function instalar() {
    if (!publicada) await procurar()
    if (!publicada) return
    const versao = estado.novaVersao
    cancelado = false
    mudar({ fase: 'baixando', mensagem: `Baixando a versão ${versao}…`, baixado: 0, total: publicada.tamanho })
    await Atualizacao.baixar(publicada)
    const { aberto } = await Atualizacao.instalar()
    mudar({
      fase: 'pronta',
      mensagem: aberto
        ? `A versão ${versao} já foi baixada. Confirme a instalação na tela do Android.`
        : 'Para atualizar, permita que o Controls Life instale apps e toque em Atualizar de novo.',
    })
  }

  /** Uma operação por vez. `quieto`: uma busca que a pessoa não pediu não mostra erro. */
  async function executar(acao: () => Promise<void>, quieto = false) {
    if (estado.ocupado) return estado
    estado = { ...estado, ocupado: true }
    try {
      await acao()
    } catch (erro) {
      if (cancelado) mudar({ fase: 'disponivel', mensagem: `A versão ${estado.novaVersao} está disponível.` })
      else if (quieto) mudar({ fase: 'parado', mensagem: '' })
      // O plugin já responde com um texto para a pessoa.
      else mudar({ fase: 'erro', mensagem: erro instanceof Error && erro.message ? erro.message : 'Não foi possível concluir a atualização.' })
    }
    cancelado = false
    mudar({ ocupado: false })
    return estado
  }

  const procurarSozinho = () => void (estado.ativa && executar(procurar, true))

  void Promise.resolve(Atualizacao.addListener('progresso', ({ baixado }) => mudar({ baixado }))).catch(() => {})
  // O app pode ficar dias aberto em segundo plano.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - ultimaBusca > INTERVALO) procurarSozinho()
  })

  return {
    obter: async () => estado,
    async pronto() {
      const { version } = await App.getInfo()
      mudar({ versao: version })
      procurarSozinho()
      return estado
    },
    verificar: () => executar(procurar),
    atualizar: () => executar(instalar),
    async cancelar() {
      cancelado = estado.fase === 'baixando'
      if (cancelado) await Atualizacao.cancelar()
      return estado
    },
    async mudarAtiva(ativa) {
      localStorage.setItem(CHAVE, ativa ? 'sim' : 'nao')
      mudar({ ativa })
      return estado
    },
    aoMudar(ouvinte) {
      ouvintes.add(ouvinte)
      return () => void ouvintes.delete(ouvinte)
    },
  }
}
