// Gera o controls-life-update.json ao lado do ControlsLife.exe, com tamanho e SHA-256 do executável.
const { stat, open, writeFile, rename, unlink } = require('node:fs/promises')
const { join, resolve } = require('node:path')
const { spawnSync } = require('node:child_process')
const { APP_ID, EXE_NAME, MANIFEST_NAME, MAX_SIZE, version } = require('../desktop/update-contract.cjs')
const { hashFile } = require('../desktop/portable-update.cjs')
const metadata = require('../package.json')

function versaoDoExecutavel(arquivo) {
  if (process.platform !== 'win32') throw new Error('Prepare a publicação no Windows para conferir a versão do executável.')
  const codificado = Buffer.from(arquivo, 'utf8').toString('base64')
  const script = "[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false); $file = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('" + codificado + "')); $info = [Diagnostics.FileVersionInfo]::GetVersionInfo($file); @{ version = $info.ProductVersion; product = $info.ProductName } | ConvertTo-Json -Compress"
  const resultado = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', windowsHide: true })
  if (resultado.error || resultado.status !== 0) throw new Error('Não foi possível conferir a versão do executável.')
  return JSON.parse(resultado.stdout.trim().replace(/^\uFEFF/, ''))
}

async function prepararRelease(pasta = resolve(__dirname, '..', 'dist')) {
  pasta = resolve(pasta)
  const arquivo = join(pasta, EXE_NAME), info = await stat(arquivo)
  if (!info.isFile() || info.size < 1024 || info.size > MAX_SIZE) throw new Error('Gere o ' + EXE_NAME + ' portátil antes de preparar a publicação.')
  const leitura = await open(arquivo, 'r')
  try { const inicio = Buffer.alloc(2); await leitura.read(inicio, 0, 2, 0); if (inicio.toString('ascii') !== 'MZ') throw new Error('O arquivo gerado não é um executável Windows.') } finally { await leitura.close() }
  const esperada = version(metadata.version), executavel = versaoDoExecutavel(arquivo)
  if (executavel.version?.replace(/^(\d+\.\d+\.\d+)\.0$/, '$1') !== esperada || executavel.product !== metadata.productName) throw new Error('O executável não corresponde à versão ' + esperada + ' do projeto. Gere o pacote novamente antes de publicar.')
  const valor = { schemaVersion: 1, appId: APP_ID, version: esperada, target: 'portable', platform: 'win32', arch: 'x64', file: EXE_NAME, size: info.size, sha256: await hashFile(arquivo) }
  const saida = join(pasta, MANIFEST_NAME), temporario = saida + '.tmp'
  try { await writeFile(temporario, JSON.stringify(valor, null, 2) + '\n', 'utf8'); await rename(temporario, saida) } finally { await unlink(temporario).catch(() => {}) }
  return { arquivo, manifesto: saida, versao: esperada }
}

if (require.main === module) prepararRelease(process.argv.find(v => v.startsWith('--dir='))?.slice(6))
  .then(v => console.log('Publique na Release v' + v.versao + ':\n' + v.arquivo + '\n' + v.manifesto))
  .catch(erro => { console.error(erro.message); process.exitCode = 1 })
module.exports = { prepararRelease }
