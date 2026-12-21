// Janela leve da abertura: mostra as etapas reais, inclusive a atualização pelo GitHub.
// Tem um preload próprio, sem acesso aos dados nem às credenciais.
const { app, BrowserWindow, ipcMain } = require('electron')
const { join } = require('node:path')

const etapas = {
  inicio: ['Preparando o Controls Life', 'Lendo as configurações deste computador.'],
  'update-check': ['Verificando atualizações', 'Consultando novas versões publicadas no GitHub.'],
  'update-download': ['Baixando atualização', 'Verificando e preparando a nova versão.'],
  'update-install': ['Instalando atualização', 'O aplicativo será fechado e reiniciado com a nova versão.'],
  dados: ['Abrindo seus dados', 'Carregando os módulos e a pasta de dados.'],
}

function createAbertura({ url, icone, aoPularAtualizacao, aoTentarDeNovo }) {
  let janela = null
  let concluida = false
  let estado = { fase: 'inicio', titulo: etapas.inicio[0], detalhe: etapas.inicio[1], progresso: null, contagem: '', erro: false, podePular: false, versao: app.getVersion() }

  const enviar = () => { if (janela && !janela.isDestroyed()) janela.webContents.send('abertura:estado', estado) }
  const confiavel = event => janela && !janela.isDestroyed() && event.sender === janela.webContents && event.senderFrame === janela.webContents.mainFrame && event.senderFrame.url === url

  function atualizar(fase, andamento) {
    if (concluida || !Object.hasOwn(etapas, fase)) return
    const [titulo, detalhe] = etapas[fase]
    const feito = Number(andamento?.done), total = Number(andamento?.total)
    const temTotal = fase === 'update-download' && Number.isFinite(feito) && Number.isFinite(total) && total > 0 && feito >= 0 && feito <= total
    estado = {
      ...estado, fase, titulo, detalhe, erro: false,
      progresso: temTotal ? feito / total : null,
      contagem: temTotal ? (feito / 1048576).toFixed(1) + ' de ' + (total / 1048576).toFixed(1) + ' MB · ' + Math.floor(feito / total * 100) + '%' : '',
      podePular: ['update-check', 'update-download'].includes(fase),
    }
    enviar()
  }
  function falhar() {
    if (concluida) return
    estado = { ...estado, erro: true, titulo: 'Não foi possível abrir o Controls Life', detalhe: 'Tente novamente. Seus dados continuam na pasta escolhida.', progresso: null, contagem: '', podePular: false }
    enviar()
    janela?.show()
  }
  function concluir() {
    if (concluida) return
    concluida = true
    if (janela && !janela.isDestroyed()) janela.destroy()
    janela = null
  }

  ipcMain.handle('abertura:estado', event => { if (!confiavel(event)) throw new Error('Pedido inválido.'); return estado })
  ipcMain.on('abertura:fechar', event => { if (confiavel(event)) app.quit() })
  ipcMain.on('abertura:pular', event => {
    if (!confiavel(event) || !estado.podePular) return
    estado = { ...estado, podePular: false, detalhe: 'Abrindo sem atualizar…' }
    enviar()
    aoPularAtualizacao()
  })
  ipcMain.on('abertura:tentar', event => {
    if (!confiavel(event) || !estado.erro) return
    atualizar('inicio')
    aoTentarDeNovo()
  })

  async function abrir() {
    janela = new BrowserWindow({
      width: 460, height: 380, frame: false, resizable: false, maximizable: false, fullscreenable: false,
      show: false, title: 'Abrindo o Controls Life', backgroundColor: '#1c2422', icon: icone,
      webPreferences: { preload: join(__dirname, 'abertura-preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true },
    })
    janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    janela.webContents.on('will-navigate', (event, destino) => { if (destino !== url) event.preventDefault() })
    janela.on('closed', () => { janela = null; if (!concluida) app.quit() })
    const visivel = new Promise(r => janela.once('ready-to-show', () => { janela?.show(); r() }))
    try { await janela.loadURL(url); await visivel } catch { janela?.hide() }
  }
  function focar() { if (janela && !janela.isDestroyed()) { if (janela.isMinimized()) janela.restore(); janela.show(); janela.focus(); return true } return false }

  return { abrir, atualizar, falhar, concluir, focar, concluida: () => concluida }
}

module.exports = { createAbertura }
