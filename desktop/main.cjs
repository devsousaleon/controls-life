const { app, BrowserWindow, Menu, net, protocol, shell, ipcMain, safeStorage, dialog } = require('electron')
const { mkdirSync } = require('node:fs')
const { stat } = require('node:fs/promises')
const { isAbsolute, join, relative, resolve, sep } = require('node:path')
const { pathToFileURL } = require('node:url')
const contract = require('./update-contract.cjs')
const { createPastaDados } = require('./pasta-dados.cjs')
const { createAbertura } = require('./abertura.cjs')
const { createGithubUpdater } = require('./github-updater.cjs')
const { prepareInstall, launchInstaller } = require('./portable-update.cjs')

const scheme = 'controls-life'
const host = 'app'
const home = scheme + '://' + host + '/'
const aberturaUrl = home + '_abertura/abertura.html'
const raizInterface = join(__dirname, '..', 'frontend', 'dist')
const raizAbertura = join(__dirname, 'abertura')
const icone = join(__dirname, 'icone.ico')
// Com CONTROLS_LIFE_DEV_URL (ex.: http://localhost:5173) a janela abre o servidor do Vite.
const devUrl = !app.isPackaged && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/?$/.test(process.env.CONTROLS_LIFE_DEV_URL || '') ? process.env.CONTROLS_LIFE_DEV_URL : null
const demo = process.argv.includes('--demo')

let janela = null
let abertura = null
let githubUpdater = null
let pularAtualizacao = false
let saindo = false

app.setName(contract.PRODUCT_NAME)
// Perfil fixo em %APPDATA%\Controls Life (ou --user-data-dir, usado ao reiniciar após atualizar).
const perfil = resolve(app.commandLine.getSwitchValue('user-data-dir') || join(app.getPath('appData'), contract.PRODUCT_NAME))
mkdirSync(perfil, { recursive: true })
app.setPath('userData', perfil)
app.setPath('sessionData', perfil)
const pastaDados = createPastaDados(perfil)

protocol.registerSchemesAsPrivileged([{
  scheme,
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true },
}])

// ---------- Arquivos da interface ----------

function dentroDe(raiz, nome) {
  const arquivo = resolve(raiz, '.' + nome)
  const filho = relative(raiz, arquivo)
  if (!filho || filho === '..' || filho.startsWith('..' + sep) || isAbsolute(filho)) return null
  return arquivo
}

async function servir(request) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 })
  try {
    const url = new URL(request.url)
    if (url.host !== host) return new Response(null, { status: 404 })
    const caminho = decodeURIComponent(url.pathname)
    let arquivo = caminho.startsWith('/_abertura/')
      ? dentroDe(raizAbertura, caminho.slice('/_abertura'.length))
      : dentroDe(raizInterface, caminho === '/' ? '/index.html' : caminho)
    if (!arquivo) return new Response(null, { status: 404 })
    // Página única: endereços sem arquivo voltam para o index.html.
    if (!caminho.startsWith('/_abertura/') && !(await stat(arquivo).catch(() => null))?.isFile()) {
      if (/\.[a-z0-9]+$/i.test(caminho)) return new Response(null, { status: 404 })
      arquivo = join(raizInterface, 'index.html')
    }
    const resposta = await net.fetch(pathToFileURL(arquivo).href, { method: request.method })
    if (!arquivo.endsWith('.html')) return resposta
    const headers = new Headers(resposta.headers)
    headers.set('Cache-Control', 'no-store')
    headers.set('Content-Type', 'text/html; charset=utf-8')
    return new Response(resposta.body, { status: resposta.status, headers })
  } catch {
    return new Response(null, { status: 404 })
  }
}

// ---------- Janela principal ----------

const origemConfiavel = endereco => endereco.startsWith(home) || (devUrl && endereco.startsWith(devUrl))

function criarJanela() {
  janela = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 400,
    minHeight: 500,
    show: false,
    title: contract.PRODUCT_NAME,
    backgroundColor: '#1c2422',
    icon: icone,
    autoHideMenuBar: true,
    webPreferences: { preload: join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true, spellcheck: false },
  })
  const { webContents } = janela
  const permitidas = new Set(['notifications', 'clipboard-sanitized-write', 'fullscreen'])
  const pode = (contents, permissao) => contents === webContents && permitidas.has(permissao) && origemConfiavel(contents.getURL())
  webContents.session.setPermissionRequestHandler((contents, permissao, responder) => responder(pode(contents, permissao)))
  webContents.session.setPermissionCheckHandler((contents, permissao) => Boolean(contents) && pode(contents, permissao))
  webContents.on('will-navigate', (event, url) => { if (!origemConfiavel(url)) event.preventDefault() })
  webContents.setWindowOpenHandler(({ url }) => {
    // Links externos (ex.: a página da Release) abrem no navegador do sistema.
    try {
      const destino = new URL(url)
      if (destino.protocol === 'https:' && !destino.username && !destino.password) void shell.openExternal(destino.href).catch(() => {})
    } catch {}
    return { action: 'deny' }
  })
  janela.once('ready-to-show', () => {
    abertura?.concluir()
    janela?.show()
    janela?.focus()
  })
  webContents.on('did-finish-load', () => { void githubUpdater?.markHealthy().catch(() => {}) })
  webContents.on('did-fail-load', (_e, codigo, _d, _u, principal) => { if (principal && codigo !== -3 && !saindo) abertura?.falhar() })
  webContents.on('render-process-gone', () => { if (!saindo) abertura?.falhar() })

  // Ao fechar, espera a interface terminar de gravar na pasta de dados.
  let podeFechar = false, fechando = false
  janela.on('close', event => {
    if (podeFechar) return
    event.preventDefault()
    if (fechando) return
    fechando = true
    void esperarGravacoes().then(() => githubUpdater?.flush()).catch(() => {}).finally(() => {
      podeFechar = true
      if (janela && !janela.isDestroyed()) janela.close()
    })
  })
  janela.on('closed', () => { janela = null })
  abertura?.atualizar('dados')
  void janela.loadURL(devUrl || home).catch(() => { if (!saindo) abertura?.falhar() })
}

function esperarGravacoes() {
  if (!janela || janela.isDestroyed()) return Promise.resolve()
  const limite = new Promise(r => setTimeout(r, 8000))
  return Promise.race([janela.webContents.executeJavaScript('window.controlsLifeAntesDeFechar?.()').catch(() => {}), limite])
}

// ---------- Pedidos da interface ----------

function conferirRemetente(event) {
  if (!janela || event.sender !== janela.webContents || event.senderFrame !== janela.webContents.mainFrame || !origemConfiavel(event.senderFrame.url)) throw new Error('Pedido inválido.')
}

async function instalarAtualizacao(candidato) {
  abertura?.atualizar('update-install')
  await esperarGravacoes()
  await githubUpdater?.flush()
  const preparado = await prepareInstall({ profile: perfil, target: process.env.PORTABLE_EXECUTABLE_FILE, candidate: candidato, currentVersion: app.getVersion(), demo })
  await launchInstaller(preparado)
  setImmediate(() => { abertura?.concluir(); saindo = true; app.quit() })
}

const acoes = {
  'desktop:info': () => ({ versao: app.getVersion(), empacotado: app.isPackaged }),
  'pasta:salva': () => pastaDados.salva(),
  'pasta:escolher': async () => {
    const resultado = await dialog.showOpenDialog(janela, {
      title: 'Escolha a pasta dos dados do Controls Life',
      defaultPath: app.getPath('documents'),
      buttonLabel: 'Usar esta pasta',
      properties: ['openDirectory', 'createDirectory', 'promptToCreate'],
    })
    if (resultado.canceled || !resultado.filePaths[0]) return null
    mkdirSync(resultado.filePaths[0], { recursive: true })
    return pastaDados.liberar(resultado.filePaths[0])
  },
  'pasta:usar': caminho => pastaDados.usar(caminho),
  'pasta:ler': valor => pastaDados.ler(valor),
  'pasta:escrever': valor => pastaDados.escrever(valor),
  'pasta:mostrar': async caminho => {
    const salva = await pastaDados.salva()
    if (!salva || resolve(String(caminho)).toLowerCase() !== salva.caminho.toLowerCase()) throw new Error('Pasta não liberada.')
    const erro = await shell.openPath(salva.caminho)
    if (erro) throw new Error('Não foi possível abrir a pasta.')
  },
  'github:status': () => githubUpdater.status(),
  'github:connect': valor => githubUpdater.connect(valor),
  'github:enable': valor => githubUpdater.enable(valor),
  'github:disconnect': () => githubUpdater.disconnect(),
  'github:check': () => githubUpdater.check(),
  'github:cancel': () => githubUpdater.cancel(),
  'github:update': async () => { const resultado = await githubUpdater.download(); return resultado.phase === 'ready' ? githubUpdater.apply() : resultado },
}
for (const [nome, acao] of Object.entries(acoes)) ipcMain.handle(nome, async (event, valor) => {
  conferirRemetente(event)
  return acao(valor)
})

// ---------- Abertura ----------

async function iniciar() {
  try {
    abertura.atualizar('inicio')
    if (!githubUpdater) githubUpdater = await createGithubUpdater({
      profile: perfil, safeStorage,
      currentVersion: app.isPackaged ? app.getVersion() : require('../package.json').version,
      portableTarget: app.isPackaged ? process.env.PORTABLE_EXECUTABLE_FILE : null,
      updateId: app.commandLine.getSwitchValue('controls-life-update-id'),
      request: (url, init) => net.fetch(url, init),
      install: instalarAtualizacao,
      onChange: estado => {
        if (janela && !janela.isDestroyed()) janela.webContents.send('github:status-changed', estado)
        if (['checking', 'downloading', 'installing'].includes(estado.phase)) abertura?.atualizar(estado.phase === 'downloading' ? 'update-download' : estado.phase === 'installing' ? 'update-install' : 'update-check', { done: estado.downloaded, total: estado.total })
      },
    })
    const estado = await githubUpdater.status()
    // Só o executável portátil instala; no desenvolvimento a abertura não consulta o GitHub.
    if (estado.enabled && estado.supported && !estado.issue && !githubUpdater.resumedUpdate) {
      try {
        await githubUpdater.check({ automatic: true })
        if (!pularAtualizacao && !saindo && (await githubUpdater.status()).phase === 'available') {
          await githubUpdater.download()
          if (!pularAtualizacao && !saindo && (await githubUpdater.status()).phase === 'ready') { await githubUpdater.apply(); return }
        }
      } catch { /* Uma falha na verificação ou no download nunca impede abrir o sistema. */ }
    }
    if (!saindo && !janela) criarJanela()
  } catch { if (!saindo) abertura.falhar() }
}

app.on('before-quit', () => { saindo = true; githubUpdater?.cancel() })

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.setAppUserModelId(contract.APP_ID)
  app.on('second-instance', () => {
    if (!janela) { abertura?.focar(); return }
    if (janela.isMinimized()) janela.restore()
    janela.show()
    janela.focus()
  })
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null)
    protocol.handle(scheme, servir)
    abertura = createAbertura({
      url: aberturaUrl,
      icone,
      aoPularAtualizacao: () => { pularAtualizacao = true; githubUpdater?.cancel() },
      aoTentarDeNovo: () => {
        if (janela && !janela.isDestroyed()) { abertura.atualizar('dados'); janela.reload() } else void iniciar()
      },
    })
    await abertura.abrir()
    if (!saindo) await iniciar()
  })
  app.on('window-all-closed', () => app.quit())
}
