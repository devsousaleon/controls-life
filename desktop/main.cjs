const { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, net, Notification, protocol, shell, Tray } = require('electron')
const { existsSync, mkdirSync, mkdtempSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { basename, dirname, extname, isAbsolute, join, relative, resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const locais = require('./local-dos-dados.cjs')
const { criarSaves } = require('./saves.cjs')
const { criarSegundoPlano, OCULTO } = require('./segundo-plano.cjs')

const NOME = 'Controls Life'
const ESQUEMA = 'controls-life'
const INICIO = `${ESQUEMA}://app/`
const INTERFACE = join(__dirname, '..', 'frontend', 'dist')
const SEGURANCA = [
  "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self' data:", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'",
].join('; ')

app.setName(NOME)
app.setAppUserModelId('local.controlslife.desktop')
// Permite testar sem tocar nos dados reais.
if (!app.isPackaged && process.env.CONTROLS_LIFE_APPDATA) app.setPath('appData', process.env.CONTROLS_LIFE_APPDATA)
const appData = app.getPath('appData')

protocol.registerSchemesAsPrivileged([
  { scheme: ESQUEMA, privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true } },
])

let janela = null
let bandeja = null
/** Verdadeiro quando o programa vai mesmo encerrar, e não só esconder a janela. */
let encerrando = false
const estado = locais.prepararPasta(app, appData)

if (estado.erro) avisarLocalIndisponivel()
else if (estado.segundaJanela) app.quit()
else iniciar()

function avisarLocalIndisponivel() {
  // O Chromium usa uma pasta temporária, para a padrão continuar livre.
  const temporaria = mkdtempSync(join(tmpdir(), 'controlslife-'))
  app.setPath('userData', temporaria)
  app.setPath('sessionData', temporaria)
  void app.whenReady().then(async () => {
    const { response } = await dialog.showMessageBox({
      type: 'warning',
      title: NOME,
      message: 'A pasta dos seus dados não está disponível',
      detail:
        (estado.pasta ? `Local configurado: ${estado.pasta}\n\nConecte a unidade ou restaure a pasta e abra o programa novamente.` : 'A configuração do local dos dados não pôde ser lida.') +
        '\n\nTambém é possível voltar para a pasta padrão. Os dados do local configurado não serão excluídos nem copiados.',
      buttons: ['Fechar', 'Usar a pasta padrão'],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
    })
    if (response === 1) {
      locais.gravarConfiguracao(appData, { versao: 1, pasta: '', pendente: null, limpar: '' })
      app.relaunch()
    }
  }).catch((erro) => dialog.showErrorBox(NOME, erro.message)).finally(() => app.quit())
}

function iniciar() {
  const saves = criarSaves(estado.pasta)
  const segundoPlano = criarSegundoPlano(app, estado.pasta)
  let aviso = estado.falhou
    ? { tipo: 'erro', texto: `${estado.falhou} Seus dados continuam em ${estado.pasta}.` }
    : estado.mudou
      ? { tipo: 'sucesso', texto: `Seus dados foram movidos para ${estado.pasta}.${estado.sobrou ? ' A pasta anterior será excluída na próxima abertura.' : ''}` }
      : null

  const daInterface = ({ senderFrame }) =>
    Boolean(janela && senderFrame && senderFrame === janela.webContents.mainFrame && senderFrame.url.startsWith(INICIO))

  ipcMain.on('saves', (evento, acao, ...valores) => {
    try {
      if (!daInterface(evento) || !['chaves', 'ler', 'gravar', 'remover'].includes(acao)) throw new Error('Pedido inválido.')
      evento.returnValue = { valor: saves[acao](...valores) }
    } catch (erro) {
      evento.returnValue = { erro: erro.message }
    }
  })
  ipcMain.on('focar', (evento) => daInterface(evento) && mostrarJanela())

  const acoesDoLocal = {
    obter: () => ({
      pasta: estado.pasta,
      escolhida: locais.lerConfiguracao(appData).pasta,
      padrao: locais.pastaPadrao(appData),
    }),
    aviso() {
      const atual = aviso
      aviso = null
      return atual
    },
    async escolher() {
      const { canceled, filePaths } = await dialog.showOpenDialog(janela, {
        title: 'Escolher onde salvar os dados',
        properties: ['openDirectory', 'createDirectory'],
      })
      return canceled ? null : (filePaths[0] ?? null)
    },
    mudar(valor) {
      // Em desenvolvimento o executável fica no projeto; a pasta dele também não pode ser usada.
      const resultado = locais.pedirMudanca({ appData, valor, proibidas: [dirname(process.execPath)] })
      // O Chromium mantém a pasta aberta, então ela é movida na próxima abertura.
      if (resultado.mudou) {
        app.relaunch()
        setTimeout(() => app.quit(), 300)
      }
      return resultado
    },
    async abrirPasta() {
      mkdirSync(saves.diretorio, { recursive: true })
      if (await shell.openPath(saves.diretorio)) throw new Error('Não foi possível abrir a pasta.')
    },
  }
  ipcMain.handle('local', async (evento, acao, valor) => {
    try {
      if (!daInterface(evento) || !Object.hasOwn(acoesDoLocal, acao)) throw new Error('Pedido inválido.')
      return { valor: await acoesDoLocal[acao](valor) }
    } catch (erro) {
      return { erro: erro.message }
    }
  })

  ipcMain.handle('segundo-plano', (evento, acao, mudanca) => {
    try {
      if (!daInterface(evento) || !['obter', 'mudar'].includes(acao)) throw new Error('Pedido inválido.')
      const valor = segundoPlano[acao](mudanca)
      atualizarBandeja(valor.bandeja)
      return { valor }
    } catch (erro) {
      return { erro: erro.message }
    }
  })

  app.on('second-instance', (_evento, argumentos) => {
    if (!argumentos.includes(OCULTO)) mostrarJanela()
  })
  app.on('before-quit', () => {
    encerrando = true
  })
  app.on('window-all-closed', () => app.quit())
  void app.whenReady().then(() => {
    try {
      // Abrir com um save ilegível pelo sistema faria os dados parecerem apagados.
      saves.chaves().forEach((chave) => saves.ler(chave))
    } catch (erro) {
      dialog.showErrorBox(NOME, `Não foi possível ler os dados em ${saves.diretorio}.\n\n${erro.message}\n\nNada foi alterado. Feche outros programas que usem esses arquivos e tente de novo.`)
      app.quit()
      return
    }
    Menu.setApplicationMenu(null)
    protocol.handle(ESQUEMA, servirInterface)
    const { bandeja: usarBandeja } = segundoPlano.obter()
    atualizarBandeja(usarBandeja)
    // Sem o ícone ao lado do relógio, uma janela oculta não teria como ser aberta.
    criarJanela(segundoPlano, bandeja !== null && process.argv.includes(OCULTO))
  })
}

/** Ícone ao lado do relógio, por onde a janela volta a aparecer e o programa é encerrado. */
function atualizarBandeja(usar) {
  if (!usar) {
    bandeja?.destroy()
    bandeja = null
    if (janela && !janela.isVisible()) mostrarJanela()
    return
  }
  if (bandeja) return
  try {
    bandeja = new Tray(join(__dirname, 'icone.png'))
  } catch {
    // Sem o ícone, fechar a janela encerra o programa, como antes.
    return
  }
  bandeja.setToolTip(NOME)
  bandeja.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Abrir', click: mostrarJanela },
      { type: 'separator' },
      { label: 'Sair', click: () => app.quit() },
    ]),
  )
  bandeja.on('click', mostrarJanela)
}

async function servirInterface(pedido) {
  const { host, pathname } = new URL(pedido.url)
  const arquivo = resolve(INTERFACE, `.${pathname === '/' ? '/index.html' : decodeURIComponent(pathname)}`)
  const dentro = relative(INTERFACE, arquivo)
  if (host !== 'app' || !dentro || dentro.startsWith('..') || isAbsolute(dentro)) return new Response(null, { status: 404 })
  try {
    const resposta = await net.fetch(pathToFileURL(arquivo).href)
    const cabecalhos = new Headers(resposta.headers)
    cabecalhos.set('Content-Security-Policy', SEGURANCA)
    return new Response(resposta.body, { status: resposta.status, headers: cabecalhos })
  } catch {
    return new Response(null, { status: 404 })
  }
}

function mostrarJanela() {
  if (!janela) return
  if (!janela.isVisible()) janela.show()
  if (janela.isMinimized()) janela.restore()
  janela.focus()
}

function criarJanela(segundoPlano, oculta) {
  // Já aparece com a cor do tema: janela oculta é desacelerada pelo Windows e demora mais para abrir.
  janela = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 380,
    minHeight: 520,
    show: !oculta,
    title: NOME,
    icon: join(__dirname, 'icone.png'),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#141918' : '#f3f5f4',
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Os lembretes precisam funcionar com a janela minimizada ou fechada para a bandeja.
      backgroundThrottling: false,
    },
  })
  const { webContents } = janela
  const permitida = (conteudo, permissao) => conteudo === webContents && permissao === 'notifications' && webContents.getURL().startsWith(INICIO)
  webContents.session.setPermissionRequestHandler((conteudo, permissao, responder) => responder(permitida(conteudo, permissao)))
  webContents.session.setPermissionCheckHandler((conteudo, permissao) => permitida(conteudo, permissao))
  webContents.session.on('will-download', (_evento, item) => item.setSavePath(caminhoLivre(app.getPath('downloads'), item.getFilename())))
  webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  webContents.on('will-navigate', (evento, url) => {
    if (!url.startsWith(INICIO)) evento.preventDefault()
  })
  janela.on('close', (evento) => {
    if (encerrando || !bandeja) return
    evento.preventDefault()
    janela.hide()
    if (segundoPlano.precisaAvisar() && Notification.isSupported()) {
      const aviso = new Notification({
        title: 'O Controls Life continua aberto',
        body: 'Ele fica ao lado do relógio para os lembretes funcionarem. Em Configurações, você pode mudar isso.',
        icon: join(__dirname, 'icone.png'),
      })
      aviso.on('click', mostrarJanela)
      aviso.show()
    }
  })
  // O Windows está desligando ou saindo da conta: não segurar a janela.
  janela.on('session-end', () => {
    encerrando = true
  })
  janela.on('closed', () => {
    janela = null
  })
  void janela.loadURL(INICIO)
}

/** "backup.json", "backup (1).json"… para não substituir um arquivo baixado antes. */
function caminhoLivre(pasta, nome) {
  const extensao = extname(nome)
  const base = basename(nome, extensao)
  let caminho = join(pasta, nome)
  for (let n = 1; existsSync(caminho); n++) caminho = join(pasta, `${base} (${n})${extensao}`)
  return caminho
}
