// Gera a interface, o ControlsLife.exe portátil e o JSON da atualização em dist/.
// Uso: npm run release:windows
const { spawnSync } = require('node:child_process')
const { resolve } = require('node:path')
const { prepararRelease } = require('./preparar-release.cjs')
const { EXE_NAME, MANIFEST_NAME } = require('../desktop/update-contract.cjs')

function rodar(comando, argumentos, opcoes = {}) {
  const resultado = spawnSync(comando, argumentos, { stdio: 'inherit', windowsHide: true, ...opcoes })
  if (resultado.error || resultado.status !== 0) throw new Error('Falhou: ' + [comando, ...argumentos].join(' ') + (resultado.error ? ' (' + resultado.error.message + ')' : ''))
}

async function main() {
  const extras = process.argv.slice(2)
  if (extras.some(v => /^--(?:ia32|arm64|universal|mac|linux)(?:=|$)/.test(v))) throw new Error('Esta publicação é para Windows x64.')
  const raiz = resolve(__dirname, '..')
  // No Windows o npm é um .cmd: roda pelo cmd.exe, sem a opção shell (depreciada com argumentos).
  if (process.platform === 'win32') rodar(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm run build'], { cwd: resolve(raiz, 'frontend') })
  else rodar('npm', ['run', 'build'], { cwd: resolve(raiz, 'frontend') })
  rodar(process.execPath, [require.resolve('electron-builder/cli.js'), '--win', 'portable', '--x64', ...extras], { cwd: raiz })
  const saida = extras.find(v => v.startsWith('--config.directories.output='))?.slice('--config.directories.output='.length) || require('../package.json').build.directories.output
  const publicado = await prepararRelease(resolve(raiz, saida))
  console.log('\nPublicação preparada: versão ' + publicado.versao + '.')
  console.log('Crie a Release v' + publicado.versao + ' no GitHub e anexe ' + EXE_NAME + ' e ' + MANIFEST_NAME + '.')
}

main().catch(erro => { console.error(erro.message); process.exitCode = 1 })
