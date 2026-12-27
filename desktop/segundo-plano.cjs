/** Bandeja do Windows e atalho global. Com a bandeja ligada, fechar a janela não encerra os avisos. */
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const ATALHO = 'Control+Alt+P'
const PADRAO = { bandeja: true, atalho: true, avisou: false }

/** Opções do programa, em um arquivo da pasta dos dados. Se não der para ler, valem as iniciais. */
function criarOpcoes(pasta) {
  const arquivo = join(pasta, 'segundo-plano.json')
  const ler = () => {
    let salvas = {}
    try {
      salvas = JSON.parse(readFileSync(arquivo, 'utf8')) ?? {}
    } catch {}
    return Object.fromEntries(
      Object.entries(PADRAO).map(([nome, inicial]) => [nome, typeof salvas[nome] === 'boolean' ? salvas[nome] : inicial]),
    )
  }
  return {
    ler,
    mudar(mudanca) {
      const novas = { ...ler() }
      for (const [nome, valor] of Object.entries(mudanca ?? {})) {
        if (!Object.hasOwn(PADRAO, nome) || typeof valor !== 'boolean') throw new Error('Opção inválida.')
        novas[nome] = valor
      }
      writeFileSync(arquivo, JSON.stringify(novas))
      return novas
    },
  }
}

/** `electron` é recebido de fora para os testes não precisarem abrir o programa. */
function criarSegundoPlano({ electron, pasta, icone, nome, abrir, baterPonto }) {
  const { app, globalShortcut, Menu, nativeImage, Notification, Tray } = electron
  const opcoes = criarOpcoes(pasta)
  let bandeja = null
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
      bandeja = new Tray(nativeImage.createFromPath(icone).resize({ width: 32, height: 32, quality: 'best' }))
      bandeja.on('click', abrir)
    } else if (!comBandeja && bandeja) {
      bandeja.destroy()
      bandeja = null
    }
    montarMenu()
  }

  const obter = () => {
    const { bandeja: ligada, atalho } = opcoes.ler()
    return { bandeja: ligada, atalho, atalhoOcupado: ocupado }
  }

  app.on('before-quit', () => {
    saindo = true
  })
  app.on('will-quit', () => globalShortcut.unregisterAll())

  return {
    aplicar,
    obter,
    mudar(mudanca) {
      opcoes.mudar(mudanca)
      aplicar()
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
      // O Windows está encerrando: não segura o desligamento.
      janela.on('query-session-end', () => {
        saindo = true
      })
      janela.on('close', (evento) => {
        if (saindo || !bandeja) return
        evento.preventDefault()
        janela.hide()
        if (opcoes.ler().avisou) return
        try {
          opcoes.mudar({ avisou: true })
        } catch {
          // Sem poder gravar, o aviso aparece de novo na próxima vez.
        }
        new Notification({
          title: `${nome} continua aberto`,
          body: 'Os avisos seguem ativos. Para encerrar, use o ícone ao lado do relógio.',
        }).show()
      })
    },
  }
}

module.exports = { ATALHO, criarOpcoes, criarSegundoPlano }
