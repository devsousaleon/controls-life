/**
 * Onde ficam os dados. Mesmo processo do SeeYouTV: a pasta padrão é %APPDATA%\ControlsLife e, ao
 * escolher outro lugar, a pasta inteira é levada para <escolhida>\ControlsLife na próxima abertura.
 */
const { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } = require('node:fs')
const { basename, dirname, isAbsolute, join, relative, resolve, sep } = require('node:path')
const { randomUUID } = require('node:crypto')

const PASTA = 'ControlsLife'
const MARCADOR = 'mudanca-de-local.json'
/** Arquivos que o Chromium recria sozinho: não contam como dados nem precisam ser copiados. */
const DESCARTAVEIS = new Set([
  'Cache', 'Code Cache', 'GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'GrShaderCache', 'ShaderCache',
  'GPUPersistentCache', 'Crashpad', 'Crash Reports', 'lockfile', 'DevToolsActivePort',
])

const falha = (mensagem) => new Error(mensagem)
const normal = (caminho) => (process.platform === 'win32' ? resolve(caminho).toLowerCase() : resolve(caminho))
const mesmoCaminho = (a, b) => normal(a) === normal(b)
function contem(pai, filho) {
  const caminho = relative(resolve(pai), resolve(filho))
  return caminho === '' || (caminho !== '..' && !caminho.startsWith('..' + sep) && !isAbsolute(caminho))
}
const caminhoCompleto = (v) =>
  process.platform === 'win32' ? /^(?:[a-z]:[\\/]|\\\\[^\\/?.]+[\\/][^\\/]+)/i.test(v) : isAbsolute(v)
const ehPastaDoApp = (v) => basename(v).toLowerCase() === PASTA.toLowerCase()

function temDados(pasta) {
  if (!existsSync(pasta)) return false
  if (!lstatSync(pasta).isDirectory()) throw falha('A pasta dos dados é inválida.')
  return readdirSync(pasta).some((nome) => !DESCARTAVEIS.has(nome))
}

// A escolha não pode ficar dentro da pasta dos dados: é ela que diz onde a pasta está.
const arquivoDeConfiguracao = (appData) => join(resolve(appData), `${PASTA}-local.json`)
const pastaPadrao = (appData) => join(resolve(appData), PASTA)
const localDe = (appData, pasta) => pasta || pastaPadrao(appData)

function lerConfiguracao(appData) {
  let texto
  try {
    texto = readFileSync(arquivoDeConfiguracao(appData), 'utf8')
  } catch (erro) {
    if (erro.code === 'ENOENT') return { versao: 1, pasta: '', pendente: null, limpar: '' }
    throw erro
  }
  const v = JSON.parse(texto.replace(/^\uFEFF/, ''))
  const valida = (p) => p === '' || (typeof p === 'string' && caminhoCompleto(p) && ehPastaDoApp(p))
  const pendenteValido = v?.pendente === null || (typeof v?.pendente?.id === 'string' && valida(v.pendente.pasta))
  if (v?.versao !== 1 || !valida(v.pasta) || !valida(v.limpar) || !pendenteValido) {
    throw falha('A configuração do local dos dados é inválida.')
  }
  return { versao: 1, pasta: v.pasta, pendente: v.pendente, limpar: v.limpar }
}

function gravarConfiguracao(appData, valor) {
  const arquivo = arquivoDeConfiguracao(appData)
  if (!valor.pasta && !valor.pendente && !valor.limpar) return rmSync(arquivo, { force: true })
  const temporario = `${arquivo}.${randomUUID()}.tmp`
  try {
    writeFileSync(temporario, JSON.stringify(valor, null, 2), 'utf8')
    renameSync(temporario, arquivo)
  } finally {
    rmSync(temporario, { force: true })
  }
}

/** Uma pasta só do app evita misturar (ou apagar) outros arquivos da pessoa. Vazio é a pasta padrão. */
function resolverPasta(appData, valor) {
  if (typeof valor !== 'string' || valor.length > 1000 || valor.includes('\0')) throw falha('Informe uma pasta válida.')
  const texto = valor.trim().replace(/^"(.*)"$/, '$1').trim()
  if (!texto) return ''
  if (!caminhoCompleto(texto)) throw falha('Informe o caminho completo da pasta, como D:\\Meus dados.')
  const escolhida = resolve(texto)
  const pasta = ehPastaDoApp(escolhida) ? escolhida : join(escolhida, PASTA)
  return mesmoCaminho(pasta, pastaPadrao(appData)) ? '' : pasta
}

/** Confere o destino e deixa a mudança marcada para a próxima abertura. */
function pedirMudanca({ appData, valor, proibidas = [] }) {
  const configuracao = lerConfiguracao(appData)
  const pasta = resolverPasta(appData, valor)
  const origem = localDe(appData, configuracao.pasta)
  const destino = localDe(appData, pasta)
  if (mesmoCaminho(origem, destino)) return { mudou: false, pasta: destino }
  if (contem(origem, destino) || contem(destino, origem)) throw falha('Escolha uma pasta fora do local atual dos dados.')
  if (proibidas.some((p) => contem(p, destino))) throw falha('Escolha uma pasta fora dos arquivos do aplicativo.')
  let ocupada
  try {
    ocupada = temDados(destino)
  } catch {
    throw falha('O caminho informado não pode ser usado como pasta.')
  }
  if (ocupada) throw falha(`Já existem arquivos em ${destino}. Escolha outra pasta para não substituir esses dados.`)
  try {
    const pai = dirname(destino)
    const teste = join(pai, `.controlslife-${randomUUID()}.tmp`)
    mkdirSync(pai, { recursive: true })
    writeFileSync(teste, '')
    unlinkSync(teste)
  } catch {
    throw falha('Não foi possível gravar na pasta informada. Confira se ela existe e se você tem permissão.')
  }
  gravarConfiguracao(appData, { ...configuracao, pendente: { id: randomUUID(), pasta } })
  return { mudou: true, pasta: destino }
}

const removerPasta = (pasta) => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })

function mudancaCompleta(destino, id) {
  try {
    return JSON.parse(readFileSync(join(destino, MARCADOR), 'utf8')).id === id
  } catch {
    return false
  }
}

function transferir(origem, destino, id, renomear) {
  // Uma tentativa anterior pode ter sido interrompida depois de a pasta chegar inteira.
  if (mudancaCompleta(destino, id)) return
  if (temDados(destino)) throw falha('A pasta de destino já contém arquivos.')
  mkdirSync(origem, { recursive: true })
  mkdirSync(dirname(destino), { recursive: true })
  writeFileSync(join(origem, MARCADOR), JSON.stringify({ id }), 'utf8')
  if (existsSync(destino)) removerPasta(destino)
  try {
    renomear(origem, destino)
    return
  } catch {
    // Outra unidade ou pasta em uso: copia.
  }
  const preparo = join(dirname(destino), `${PASTA}-mudanca-${randomUUID()}`)
  try {
    cpSync(origem, preparo, {
      recursive: true,
      errorOnExist: true,
      force: false,
      filter(caminho) {
        if (DESCARTAVEIS.has(relative(origem, caminho).split(sep)[0]) || basename(caminho) === 'LOCK') return false
        if (lstatSync(caminho).isSymbolicLink()) throw falha('A pasta dos dados contém um vínculo que precisa ser verificado.')
        return true
      },
    })
    renameSync(preparo, destino)
  } finally {
    rmSync(preparo, { recursive: true, force: true })
  }
}

/** Roda antes de o Chromium abrir a pasta. A antiga só sai depois de a nova estar completa e registrada. */
function concluirMudanca(appData, renomear = renameSync) {
  let configuracao = lerConfiguracao(appData)
  const origem = localDe(appData, configuracao.pasta)
  if (!configuracao.pendente) return { pasta: origem, mudou: false }
  const { id, pasta } = configuracao.pendente
  const destino = localDe(appData, pasta)
  try {
    if (contem(origem, destino) || contem(destino, origem)) throw falha('A pasta de destino é inválida.')
    transferir(origem, destino, id, renomear)
    configuracao = { versao: 1, pasta, pendente: null, limpar: existsSync(origem) ? origem : '' }
    gravarConfiguracao(appData, configuracao)
  } catch (erro) {
    // Os dados chegaram, mas não deu para registrar: usa agora e registra na próxima abertura.
    if (mudancaCompleta(destino, id)) return { pasta: destino, mudou: true, sobrou: existsSync(origem) }
    try {
      gravarConfiguracao(appData, { ...lerConfiguracao(appData), pendente: null })
      rmSync(join(origem, MARCADOR), { force: true })
    } catch {}
    return {
      pasta: origem,
      mudou: false,
      falhou: erro.code === 'ENOSPC' ? 'Não há espaço suficiente no local escolhido.' : 'Não foi possível mover os arquivos.',
    }
  }
  rmSync(join(destino, MARCADOR), { force: true })
  return { pasta: destino, mudou: true, sobrou: !terminarLimpeza(appData) }
}

/** Exclui a pasta antiga que não pôde ser removida antes. */
function terminarLimpeza(appData) {
  const configuracao = lerConfiguracao(appData)
  if (!configuracao.limpar) return true
  const atual = localDe(appData, configuracao.pasta)
  if (!contem(configuracao.limpar, atual) && !contem(atual, configuracao.limpar)) {
    try {
      removerPasta(configuracao.limpar)
    } catch {
      return false
    }
  }
  gravarConfiguracao(appData, { ...configuracao, limpar: '' })
  return true
}

/** Define a pasta desta abertura. Devolve `erro` se o local configurado não estiver disponível. */
function prepararPasta(app, appData) {
  let pasta = ''
  try {
    const configuracao = lerConfiguracao(appData)
    pasta = localDe(appData, configuracao.pasta)
    // Unidade desconectada: não abrir vazio como se os dados tivessem sumido.
    if (configuracao.pasta && !existsSync(pasta) && !(configuracao.pendente && mudancaCompleta(localDe(appData, configuracao.pendente.pasta), configuracao.pendente.id))) {
      return { pasta, erro: true }
    }
    mkdirSync(pasta, { recursive: true })
    app.setPath('userData', pasta)
    // Nada pode ser movido enquanto outra janela ainda usa a pasta.
    if (!app.requestSingleInstanceLock()) return { pasta, segundaJanela: true }
    let resultado = { pasta, mudou: false }
    if (configuracao.pendente) {
      app.releaseSingleInstanceLock()
      resultado = concluirMudanca(appData)
      mkdirSync(resultado.pasta, { recursive: true })
      app.setPath('userData', resultado.pasta)
      if (!app.requestSingleInstanceLock()) return { ...resultado, segundaJanela: true }
    } else terminarLimpeza(appData)
    app.setPath('sessionData', resultado.pasta)
    return resultado
  } catch {
    return { pasta, erro: true }
  }
}

module.exports = {
  arquivoDeConfiguracao, pastaPadrao, lerConfiguracao, gravarConfiguracao, pedirMudanca, concluirMudanca, prepararPasta,
}
