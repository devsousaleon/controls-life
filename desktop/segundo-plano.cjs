/** Bandeja, início com o Windows e atalho global. Com a bandeja ligada, fechar a janela não encerra os avisos. */
const { readFileSync, renameSync, rmSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const ATALHO = 'Control+Alt+P'
/** Passado pelo Windows ao iniciar, para abrir sem mostrar a janela. */
const OCULTO = '--oculto'
const PADRAO = { bandeja: true, atalho: true, avisado: false }

/** Ficam junto dos dados, mas fora dos saves e do backup. Se não der para ler, valem as iniciais. */
function criarOpcoes(pasta) {
  const arquivo = join(pasta, 'segundo-plano.json')
  const temporario = `${arquivo}.tmp`
  const carregar = () => {
    let salvas = {}
    try {
      salvas = JSON.parse(readFileSync(arquivo, 'utf8')) ?? {}
    } catch {}
    return Object.fromEntries(
      Object.entries(PADRAO).map(([nome, inicial]) => [nome, typeof salvas[nome] === 'boolean' ? salvas[nome] : inicial]),
    )
  }
  let atuais = carregar()
  return {
    ler: () => atuais,
    mudar(mudanca) {
      const novas = { ...atuais }
      for (const [nome, valor] of Object.entries(mudanca ?? {})) {
        if (!Object.hasOwn(PADRAO, nome) || typeof valor !== 'boolean') throw new Error('Opção inválida.')
        novas[nome] = valor
      }
      try {
        writeFileSync(temporario, JSON.stringify(novas, null, 2), 'utf8')
        renameSync(temporario, arquivo)
      } finally {
        rmSync(temporario, { force: true })
      }
      atuais = novas
    },
  }
}

/** `electron` é recebido de fora para os testes não precisarem abrir o programa. */
function criarSegundoPlano({ electron, pasta, icone, nome, abrir, baterPonto }) {
  const { app, globalShortcut, Menu, nativeImage, Notification, Tray } = electron
  const opcoes = criarOpcoes(pasta)
  let bandeja = null
  let acompanhada = null
  let ocupado = false
  let saindo = false
  let ponto = { resumo: '', acao: null }

  function montarMenu() {
    if (!bandeja) return
    bandeja.setToolTip([nome, ponto.resumo].filter(Boolean).join('\n').slice(0, 127))
    bandeja.setContextMenu(
      Menu.buildFromTemplate([
        ...(ponto.resumo ? [{ label: ponto.resumo, enabled: false }] : []),
        {
          label: ponto.acao ?? 'Bater ponto',
          enabled: ponto.acao !== null,
          click: baterPonto,
          ...(opcoes.ler().atalho && !ocupado ? { accelerator: ATALHO } : {}),
        },
        { type: 'separator' },
        { label: `Abrir ${nome}`, click: abrir },
        { label: 'Sair', click: () => app.quit() },
      ]),
    )
  }

  function aplicar() {
    const { bandeja: comBandeja, atalho } = opcoes.ler()
    globalShortcut.unregister(ATALHO)
    ocupado = atalho && !globalShortcut.register(ATALHO, baterPonto)
    if (comBandeja && !bandeja) {
      try {
        bandeja = new Tray(nativeImage.createFromPath(icone).resize({ width: 32, height: 32, quality: 'best' }))
        bandeja.on('click', abrir)
      } catch {
        // Sem o ícone, fechar a janela encerra o programa.
      }
    } else if (!comBandeja && bandeja) {
      bandeja.destroy()
      bandeja = null
      // Sem o ícone, uma janela escondida não teria como voltar.
      if (acompanhada && !acompanhada.isVisible()) abrir()
    }
    montarMenu()
  }

  const obter = () => {
    const { bandeja: ligada, atalho } = opcoes.ler()
    return {
      bandeja: ligada,
      atalho,
      atalhoOcupado: ocupado,
      // Em desenvolvimento, registraria o electron.exe do projeto para abrir com o Windows.
      iniciar: app.isPackaged ? app.getLoginItemSettings({ args: [OCULTO] }).openAtLogin : null,
    }
  }

  app.on('before-quit', () => {
    saindo = true
  })
  app.on('will-quit', () => globalShortcut.unregisterAll())

  return {
    aplicar,
    obter,
    /** Só dá para abrir sem janela quando há um ícone por onde ela volte. */
    podeAbrirOculto: () => bandeja !== null,
    mudar({ iniciar, ...mudanca } = {}) {
      if (Object.keys(mudanca).length) {
        opcoes.mudar(mudanca)
        aplicar()
      }
      if (typeof iniciar === 'boolean' && app.isPackaged) {
        app.setLoginItemSettings({ openAtLogin: iniciar, args: [OCULTO] })
      }
      return obter()
    },
    mostrarPonto({ resumo, acao } = {}) {
      ponto = {
        resumo: typeof resumo === 'string' ? resumo : '',
        acao: typeof acao === 'string' ? acao : null,
      }
      montarMenu()
    },
    /** Esconde a janela em vez de fechar. Na primeira vez, conta para onde ela foi. */
    acompanhar(janela) {
      acompanhada = janela
      janela.on('closed', () => {
        acompanhada = null
      })
      // O Windows está desligando ou saindo da conta: não segura a janela.
      for (const evento of ['query-session-end', 'session-end']) {
        janela.on(evento, () => {
          saindo = true
        })
      }
      janela.on('close', (evento) => {
        if (saindo || !bandeja) return
        evento.preventDefault()
        janela.hide()
        if (opcoes.ler().avisado) return
        try {
          opcoes.mudar({ avisado: true })
        } catch {
          // Sem poder gravar, o aviso aparece de novo na próxima vez.
        }
        if (!Notification.isSupported()) return
        const aviso = new Notification({
          title: `O ${nome} continua aberto`,
          body: 'Ele fica ao lado do relógio para os avisos funcionarem. Em Configurações, você pode mudar isso.',
          icon: icone,
        })
        aviso.on('click', abrir)
        aviso.show()
      })
    },
  }
}

module.exports = { criarOpcoes, criarSegundoPlano, OCULTO }
