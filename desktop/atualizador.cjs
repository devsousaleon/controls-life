/** Procura, baixa e confere novas versões publicadas em Releases no GitHub. A instalação fica em instalacao.cjs. */
const { createHash, randomUUID } = require('node:crypto')
const { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } = require('node:fs')
const { open, rename, stat } = require('node:fs/promises')
const { join } = require('node:path')
const { limparTentativas, pastaDaTentativa, resumoDoArquivo, ID } = require('./instalacao.cjs')

const REPOSITORIO = 'devsousaleon/controls-life'
const INSTALADOR = 'ControlsLife-Setup.exe'
const ULTIMA = `https://api.github.com/repos/${REPOSITORIO}/releases/latest`
const ARQUIVOS = `https://github.com/${REPOSITORIO}/releases/download/`
const MAXIMO = 600 * 1024 * 1024
/** Notas maiores são cortadas: só servem para a pessoa ler antes de atualizar. */
const MAXIMO_DAS_NOTAS = 10_000
const VERSAO = /^v?((?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7}))$/

/** Falha com um texto que pode ser mostrado à pessoa. */
class Falha extends Error {}

/** "v1.2.3" ou "1.2.3" viram "1.2.3". Qualquer outro formato é null. */
const lerVersao = (texto) => (typeof texto === 'string' && VERSAO.exec(texto)?.[1]) || null

function maisNova(a, b) {
  const [x, y] = [a, b].map((versao) => versao.split('.').map(Number))
  const diferente = x.findIndex((numero, i) => numero !== y[i])
  return diferente >= 0 && x[diferente] > y[diferente]
}

/** O GitHub calcula o SHA-256 (digest) de cada arquivo anexado; é com ele que o download é conferido. */
function lerPublicacao(dados) {
  const versao = lerVersao(dados?.tag_name)
  if (!versao || dados.draft || dados.prerelease) return null
  const arquivo = Array.isArray(dados.assets) ? dados.assets.find(({ name, state }) => name === INSTALADOR && state === 'uploaded') : null
  if (!arquivo) return { versao, instalador: null }
  const sha256 = /^sha256:([a-f0-9]{64})$/i.exec(arquivo.digest ?? '')?.[1].toLowerCase()
  const { size: tamanho, browser_download_url: url } = arquivo
  if (!sha256 || !Number.isSafeInteger(tamanho) || tamanho < 1024 || tamanho > MAXIMO || typeof url !== 'string' || !url.startsWith(ARQUIVOS)) {
    throw new Falha('O instalador publicado no GitHub não pôde ser conferido.')
  }
  const notas = typeof dados.body === 'string' ? dados.body.slice(0, MAXIMO_DAS_NOTAS) : ''
  return { versao, instalador: { versao, tamanho, sha256, url, notas } }
}

/**
 * `instalado` diz se este é o programa instalado: só ele consegue se atualizar.
 * `tentativa` é o id recebido ao ser aberto por uma atualização.
 */
function criarAtualizador({ pasta, versao, instalado, tentativa = '', pedir, instalar, aoMudar = () => {} }) {
  const raiz = join(pasta, 'atualizacoes')
  const arquivo = join(raiz, 'configuracao.json')
  const config = { ativa: true, verificadaEm: null, recusada: null, baixada: null }
  let estado = { fase: 'parado', mensagem: '', novaVersao: null, notas: '', baixado: 0, total: 0 }
  let publicada = null
  let baixada = null
  let cancelador = null

  try {
    const salva = JSON.parse(readFileSync(arquivo, 'utf8'))
    config.ativa = salva.ativa !== false
    if (typeof salva.verificadaEm === 'string') config.verificadaEm = salva.verificadaEm
    config.recusada = lerVersao(salva.recusada)
    if (ID.test(salva.baixada?.id) && lerVersao(salva.baixada.versao)) config.baixada = salva.baixada
  } catch {
    // Sem configuração legível, valem as iniciais.
  }

  function gravar(mudanca) {
    Object.assign(config, mudanca)
    mkdirSync(raiz, { recursive: true })
    writeFileSync(`${arquivo}.tmp`, JSON.stringify(config, null, 2), 'utf8')
    renameSync(`${arquivo}.tmp`, arquivo)
  }

  const obter = () => ({
    ...estado,
    versao,
    instalado,
    ativa: config.ativa,
    verificadaEm: config.verificadaEm,
    ocupado: cancelador !== null || estado.fase === 'instalando',
  })
  function mudar(mudanca) {
    estado = { ...estado, ...mudanca }
    aoMudar(obter())
  }

  /** Resultado que o auxiliar deixou, quando a versão nova não abriu e a anterior voltou. */
  function lerResultado() {
    const ultimo = join(raiz, 'ultimo-resultado.json')
    let resultado
    try {
      resultado = JSON.parse(readFileSync(ultimo, 'utf8'))
    } catch {
      return null
    }
    rmSync(ultimo, { force: true })
    const nova = lerVersao(resultado?.version)
    if (resultado?.status === 'failed' && nova) {
      gravar({ recusada: nova })
      mudar({
        fase: 'recusada',
        novaVersao: nova,
        mensagem:
          resultado.code === 'rollback_failed'
            ? 'A atualização falhou e a versão anterior não pôde ser restaurada. Instale o Controls Life de novo; seus dados estão preservados.'
            : `Não foi possível instalar a versão ${nova}. A versão ${versao} continua funcionando, e seus dados estão preservados.`,
      })
    } else if (config.recusada) gravar({ recusada: null })
    return ID.test(resultado?.id) ? resultado.id : null
  }

  /** Uma operação por vez. O motivo de uma falha fica no estado. */
  async function executar(acao) {
    if (obter().ocupado) return obter()
    const controle = (cancelador = new AbortController())
    try {
      await acao(controle.signal)
    } catch (erro) {
      if (controle.signal.aborted) mudar({ fase: 'cancelada', mensagem: 'Atualização cancelada.' })
      else {
        mudar({
          fase: 'erro',
          mensagem: erro instanceof Falha ? erro.message : 'Não foi possível concluir a atualização. Confira o espaço livre e tente de novo.',
        })
      }
    } finally {
      cancelador = null
      mudar({})
    }
    return obter()
  }

  async function acessar(url, opcoes) {
    try {
      return await pedir(url, { credentials: 'omit', cache: 'no-store', ...opcoes })
    } catch {
      throw new Falha('Não foi possível acessar o GitHub. Confira a internet e tente de novo.')
    }
  }

  function esquecerBaixada() {
    if (config.baixada) rmSync(pastaDaTentativa(pasta, config.baixada.id), { recursive: true, force: true })
    baixada = null
    gravar({ baixada: null })
  }

  const pronta = () =>
    mudar({
      fase: 'pronta',
      novaVersao: baixada.versao,
      notas: typeof baixada.notas === 'string' ? baixada.notas : '',
      mensagem: `A versão ${baixada.versao} já foi baixada. Ela será instalada na próxima vez que o programa abrir, ou agora, se você preferir.`,
    })

  async function procurar(sinal, automatica) {
    mudar({ fase: 'verificando', mensagem: 'Procurando novas versões…', notas: '', baixado: 0, total: 0 })
    publicada = null
    const resposta = await acessar(ULTIMA, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.any([sinal, AbortSignal.timeout(15_000)]),
    })
    if (resposta.status === 403 || resposta.status === 429) throw new Falha('O GitHub pediu uma pausa nas consultas. Tente de novo mais tarde.')
    if (!resposta.ok && resposta.status !== 404) throw new Falha('O GitHub está indisponível no momento. Tente de novo mais tarde.')
    let publicacao = null
    if (resposta.ok) {
      const dados = await resposta.json().catch(() => {
        throw new Falha('O GitHub enviou uma resposta inválida. Tente de novo mais tarde.')
      })
      publicacao = lerPublicacao(dados)
    }
    gravar({ verificadaEm: new Date().toISOString() })

    if (!publicacao || !maisNova(publicacao.versao, versao)) {
      if (config.baixada) esquecerBaixada()
      mudar({ fase: 'atual', novaVersao: null, mensagem: 'Você já usa a versão mais recente.' })
      return
    }
    const { versao: nova, instalador } = publicacao
    if (baixada && instalador?.sha256 === baixada.sha256) return pronta()
    if (config.baixada) esquecerBaixada()
    if (!instalador) {
      mudar({ fase: 'atual', novaVersao: null, mensagem: `A versão ${nova} foi publicada sem o instalador para Windows.` })
    } else if (automatica && config.recusada === nova) {
      mudar({ fase: 'recusada', novaVersao: nova, mensagem: `A versão ${nova} não pôde ser instalada antes. Você pode tentar de novo em Configurações.` })
    } else {
      publicada = instalador
      mudar({ fase: 'disponivel', novaVersao: nova, notas: instalador.notas, mensagem: `A versão ${nova} está disponível.` })
    }
  }

  async function baixar(sinal) {
    const { url, ...dados } = publicada
    const id = randomUUID()
    const destino = pastaDaTentativa(pasta, id)
    const parcial = join(destino, 'download.part')
    mkdirSync(destino, { recursive: true })
    mudar({ fase: 'baixando', mensagem: `Baixando a versão ${dados.versao}…`, baixado: 0, total: dados.tamanho })
    let saida = null
    let completo = false
    try {
      const resposta = await acessar(url, { signal: AbortSignal.any([sinal, AbortSignal.timeout(30 * 60_000)]) })
      if (!resposta.ok || !resposta.body) throw new Falha('O instalador não está disponível no GitHub. Tente de novo mais tarde.')
      saida = await open(parcial, 'wx')
      const resumo = createHash('sha256')
      let baixado = 0
      let avisado = 0
      const partes = resposta.body[Symbol.asyncIterator]()
      for (;;) {
        const { done, value } = await partes.next().catch(() => {
          throw new Falha('O download foi interrompido. Tente de novo.')
        })
        if (done) break
        baixado += value.length
        if (baixado > dados.tamanho) break
        resumo.update(value)
        await saida.writeFile(value)
        if (Date.now() - avisado > 200) {
          avisado = Date.now()
          mudar({ baixado })
        }
      }
      sinal.throwIfAborted()
      await saida.close()
      saida = null
      if (baixado !== dados.tamanho || resumo.digest('hex') !== dados.sha256) {
        throw new Falha('O download não passou na conferência e foi descartado. Tente de novo.')
      }
      await rename(parcial, join(destino, 'download.exe'))
      gravar({ baixada: { ...dados, id } })
      baixada = config.baixada
      completo = true
      pronta()
    } finally {
      await saida?.close().catch(() => {})
      if (!completo) rmSync(destino, { recursive: true, force: true })
    }
  }

  async function aplicar(opcoes) {
    const escolhida = baixada
    mudar({ fase: 'instalando', mensagem: 'O programa vai fechar e abrir sozinho na nova versão.' })
    // Uma tentativa interrompida não se repete a cada abertura; quem confirma o sucesso é o auxiliar.
    baixada = null
    gravar({ baixada: null })
    try {
      await instalar({ ...escolhida, arquivo: join(pastaDaTentativa(pasta, escolhida.id), 'download.exe') }, opcoes)
    } catch {
      gravar({ recusada: escolhida.versao })
      throw new Falha('Não foi possível iniciar a instalação. A versão atual continua funcionando.')
    }
  }

  const ultima = lerResultado()
  try {
    limparTentativas(pasta, [tentativa, ultima, config.baixada?.id])
  } catch {
    // Um arquivo em uso é removido em outra abertura.
  }

  return {
    obter,
    mudarAtiva(ativa) {
      if (typeof ativa !== 'boolean') throw new Error('Opção inválida.')
      gravar({ ativa })
      mudar({})
      return obter()
    },
    verificar: () => executar((sinal) => procurar(sinal, false)),
    /** Procura e baixa sem perguntar. A instalação fica para a próxima abertura. */
    async verificarSozinho() {
      if (!instalado || !config.ativa || baixada) return
      await executar(async (sinal) => {
        await procurar(sinal, true)
        if (publicada) await baixar(sinal)
      })
    },
    /** O que a pessoa pede com "Atualizar agora". */
    atualizar: () =>
      executar(async (sinal) => {
        if (!instalado) throw new Falha('Só o programa instalado consegue se atualizar.')
        if (!baixada && !publicada) await procurar(sinal, false)
        if (!baixada && publicada) await baixar(sinal)
        if (baixada) await aplicar({})
      }),
    /** Instala o que foi baixado antes. Devolve true se o programa vai fechar. */
    async instalarBaixada(opcoes) {
      const salva = config.baixada
      if (!salva) return false
      const caminho = join(pastaDaTentativa(pasta, salva.id), 'download.exe')
      let serve = false
      try {
        serve =
          instalado &&
          maisNova(salva.versao, versao) &&
          config.recusada !== salva.versao &&
          (await stat(caminho)).size === salva.tamanho &&
          (await resumoDoArquivo(caminho)) === salva.sha256
      } catch {
        // Sem o arquivo, ele é baixado de novo.
      }
      if (!serve) {
        esquecerBaixada()
        return false
      }
      baixada = salva
      // Aberto por uma atualização ou com a opção desligada, espera a pessoa pedir.
      if (!config.ativa || tentativa) {
        pronta()
        return false
      }
      return (await executar(() => aplicar(opcoes))).fase === 'instalando'
    },
    atualizado: () => mudar({ fase: 'atualizado', novaVersao: null, mensagem: `Atualizado para a versão ${versao}.` }),
    cancelar() {
      if (estado.fase !== 'instalando') cancelador?.abort()
      return obter()
    },
  }
}

module.exports = { criarAtualizador, lerPublicacao, lerVersao, maisNova }
