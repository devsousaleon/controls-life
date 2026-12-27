/**
 * Instala uma versão já baixada. O programa não pode trocar os próprios arquivos enquanto está aberto, então
 * um auxiliar em PowerShell espera ele fechar, instala, abre a versão nova e volta à anterior se ela falhar.
 */
const { createHash } = require('node:crypto')
const { cpSync, createReadStream, existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } = require('node:fs')
const { stat } = require('node:fs/promises')
const { spawn } = require('node:child_process')
const { basename, dirname, join, resolve } = require('node:path')

const ID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
const ARGUMENTO = 'atualizacao-id'
const DESINSTALADOR = 'Uninstall Controls Life.exe'
/** nsis.guid do package.json: é onde o instalador registra a pasta do programa. */
const REGISTRO = 'Software\\ee7076e1-d70f-56b4-9809-dd0ec7e1dbda'
/** O instalador guarda uma cópia de si mesmo aqui. É com ela que se volta à versão anterior. */
const instaladorGuardado = () => join(process.env.LOCALAPPDATA ?? '', 'controls-life-desktop-updater', 'installer.exe')

function pastaDaTentativa(pasta, id) {
  if (!ID.test(id)) throw new Error('Identificador de atualização inválido.')
  return join(resolve(pasta), 'atualizacoes', id)
}

/** Remove as tentativas anteriores, menos as indicadas. */
function limparTentativas(pasta, manter) {
  const raiz = join(pasta, 'atualizacoes')
  if (!existsSync(raiz)) return
  for (const nome of readdirSync(raiz)) {
    if (ID.test(nome) && !manter.includes(nome)) rmSync(join(raiz, nome), { recursive: true, force: true })
  }
}

async function resumoDoArquivo(arquivo) {
  const resumo = createHash('sha256')
  for await (const parte of createReadStream(arquivo)) resumo.update(parte)
  return resumo.digest('hex')
}

/** A pasta gerada pelo build não tem desinstalador, então não conta como instalada. */
const estaInstalado = (executavel) => process.platform === 'win32' && existsSync(join(dirname(executavel), DESINSTALADOR))

/** A versão nova abriu e mostrou a interface: o auxiliar pode terminar. */
function confirmarAbertura({ pasta, id, versao }) {
  if (!ID.test(id)) return false
  const destino = pastaDaTentativa(pasta, id)
  try {
    const plano = JSON.parse(readFileSync(join(destino, 'plan.json'), 'utf8'))
    if (plano.id !== id || plano.version !== versao) return false
    const temporario = join(destino, 'health.tmp')
    writeFileSync(temporario, JSON.stringify({ id, version: versao, status: 'ready' }), 'utf8')
    renameSync(temporario, join(destino, 'health.json'))
    return true
  } catch {
    return false
  }
}

/** `cores` são as da janela mostrada durante a instalação. Sem elas, tudo acontece sem janela. */
async function prepararInstalacao({ pasta, dados, executavel, baixada, versao, cores = null, argumentos = [], pid = process.pid, registro = REGISTRO, guardado = instaladorGuardado() }) {
  const destino = pastaDaTentativa(pasta, baixada.id)
  const origem = join(destino, 'download.exe')
  if ((await stat(origem)).size !== baixada.tamanho || (await resumoDoArquivo(origem)) !== baixada.sha256) {
    throw new Error('O instalador mudou depois do download.')
  }
  // Cópia de segurança dos arquivos dos módulos, como estavam antes da versão nova.
  if (existsSync(dados)) cpSync(dados, join(destino, 'dados'), { recursive: true })
  const plano = {
    id: baixada.id,
    version: baixada.versao,
    currentVersion: versao,
    target: resolve(executavel),
    source: origem,
    sha256: baixada.sha256,
    appPid: pid,
    registryKey: registro,
    cachedInstaller: guardado,
    healthTimeoutSeconds: 240,
    exitTimeoutSeconds: 120,
    installTimeoutSeconds: 600,
    window: cores,
    arguments: [...argumentos, `--${ARGUMENTO}=${baixada.id}`],
  }
  // O PowerShell 5.1 só lê os acentos quando o arquivo tem BOM.
  for (const script of ['auxiliar.ps1', 'janela.ps1']) {
    writeFileSync(join(destino, script), `\ufeff${readFileSync(join(__dirname, 'atualizacao', script), 'utf8').replace(/^\ufeff/, '')}`, 'utf8')
  }
  writeFileSync(join(destino, 'icone.png'), readFileSync(join(__dirname, 'icone.png')))
  writeFileSync(join(destino, 'plan.json'), JSON.stringify(plano, null, 2), 'utf8')
  return destino
}

function lerJson(arquivo) {
  try {
    return JSON.parse(readFileSync(arquivo, 'utf8').replace(/^\ufeff/, ''))
  } catch {
    return null
  }
}

/** Resolve quando o auxiliar confirma que conferiu tudo e só espera o programa fechar. */
async function iniciarAuxiliar(destino) {
  const powershell = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  const texto = (valor) => `'${valor.replaceAll("'", "''")}'`
  const codificar = (comando) => Buffer.from(comando, 'utf16le').toString('base64')
  const id = basename(destino)
  const auxiliar = codificar(`& ${texto(join(destino, 'auxiliar.ps1'))} -PlanPath ${texto(join(destino, 'plan.json'))}`)
  // O Start-Process cria um processo independente, que continua depois que o programa fecha. O modo
  // "detached" do Node não serve: o Windows PowerShell pode terminar sem executar o script.
  const inicio = `$ErrorActionPreference = 'Stop'
$p = Start-Process -FilePath ${texto(powershell)} -ArgumentList '-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-EncodedCommand','${auxiliar}' -WindowStyle Hidden -PassThru
[IO.File]::WriteAllText(${texto(join(destino, 'launcher.json'))}, (@{ id = '${id}'; pid = $p.Id } | ConvertTo-Json -Compress))`
  const processo = spawn(powershell, ['-NoProfile', '-NonInteractive', '-EncodedCommand', codificar(inicio)], { stdio: 'ignore', windowsHide: true })
  let falhou = false
  processo.once('error', () => (falhou = true))
  processo.once('exit', (codigo) => (falhou ||= codigo !== 0))

  for (let i = 0; i < 300 && !falhou; i++) {
    if (lerJson(join(destino, 'ready.json'))?.id === id) return
    if (lerJson(join(destino, 'result.json'))) break
    await new Promise((continuar) => setTimeout(continuar, 100))
  }
  // Sem isto, um auxiliar atrasado instalaria quando a pessoa fechasse o programa.
  const auxiliarPid = lerJson(join(destino, 'launcher.json'))?.pid
  try {
    if (Number.isSafeInteger(auxiliarPid) && auxiliarPid > 0 && !lerJson(join(destino, 'result.json'))) process.kill(auxiliarPid)
  } catch {
    // Já terminou.
  }
  processo.kill()
  throw new Error('O Windows não conseguiu preparar a atualização.')
}

module.exports = { ARGUMENTO, ID, REGISTRO, confirmarAbertura, estaInstalado, iniciarAuxiliar, limparTentativas, pastaDaTentativa, prepararInstalacao, resumoDoArquivo }
