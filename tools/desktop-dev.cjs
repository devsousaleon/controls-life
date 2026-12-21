// Desenvolvimento: sobe o Vite e abre o Electron apontando para ele (recarrega ao salvar).
// Uso: npm run desktop:dev
const { spawn } = require('node:child_process')
const { resolve } = require('node:path')

const porta = 5173
const url = 'http://localhost:' + porta + '/'
const raiz = resolve(__dirname, '..')
const windows = process.platform === 'win32'

const comando = ['run', 'dev', '--', '--port', String(porta), '--strictPort']
const vite = windows
  ? spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm ' + comando.join(' ')], { cwd: resolve(raiz, 'frontend'), stdio: 'inherit' })
  : spawn('npm', comando, { cwd: resolve(raiz, 'frontend'), stdio: 'inherit' })
let electron = null
const encerrar = codigo => { electron?.kill(); vite.kill(); process.exit(codigo ?? 0) }
vite.on('exit', codigo => { if (!electron) encerrar(codigo) })

async function esperarVite() {
  for (let tentativa = 0; tentativa < 120; tentativa++) {
    try { if ((await fetch(url)).ok) return } catch {}
    await new Promise(r => setTimeout(r, 500))
  }
  throw new Error('O Vite não respondeu em ' + url)
}

esperarVite().then(() => {
  const env = { ...process.env, CONTROLS_LIFE_DEV_URL: url }
  delete env.ELECTRON_RUN_AS_NODE
  electron = spawn(require('electron'), ['.'], { cwd: raiz, stdio: 'inherit', env })
  electron.on('exit', codigo => encerrar(codigo))
}).catch(erro => { console.error(erro.message); encerrar(1) })
