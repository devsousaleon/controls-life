/** O que acontece ao fechar a janela. Fica junto dos dados, mas fora dos saves e do backup. */
const { readFileSync, renameSync, rmSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const ARQUIVO = 'segundo-plano.json'
/** Passado pelo Windows ao iniciar, para abrir sem mostrar a janela. */
const OCULTO = '--oculto'
const PADRAO = { bandeja: true, avisado: false }

/** Uma preferência ilegível volta ao padrão: não vale impedir o programa de abrir. */
function lerPreferencias(pasta) {
  try {
    const v = JSON.parse(readFileSync(join(pasta, ARQUIVO), 'utf8'))
    return { bandeja: v?.bandeja !== false, avisado: v?.avisado === true }
  } catch {
    return { ...PADRAO }
  }
}

function gravarPreferencias(pasta, { bandeja, avisado }) {
  const arquivo = join(pasta, ARQUIVO)
  const temporario = `${arquivo}.tmp`
  try {
    writeFileSync(temporario, JSON.stringify({ bandeja, avisado }, null, 2), 'utf8')
    renameSync(temporario, arquivo)
  } finally {
    rmSync(temporario, { force: true })
  }
}

/** Opções mostradas na interface. `iniciar` só existe no programa instalado. */
function criarSegundoPlano(app, pasta) {
  let preferencias = lerPreferencias(pasta)
  const guardar = (mudanca) => {
    const novas = { ...preferencias, ...mudanca }
    gravarPreferencias(pasta, novas)
    preferencias = novas
  }
  const obter = () => ({
    bandeja: preferencias.bandeja,
    // Em desenvolvimento, registraria o electron.exe do projeto para abrir com o Windows.
    iniciar: app.isPackaged ? app.getLoginItemSettings({ args: [OCULTO] }).openAtLogin : null,
  })
  return {
    obter,
    mudar(mudanca) {
      if (typeof mudanca?.bandeja === 'boolean') guardar({ bandeja: mudanca.bandeja })
      if (typeof mudanca?.iniciar === 'boolean' && app.isPackaged) {
        app.setLoginItemSettings({ openAtLogin: mudanca.iniciar, args: [OCULTO] })
      }
      return obter()
    },
    /** Verdadeiro só na primeira vez que a janela vai para a bandeja. */
    precisaAvisar() {
      if (preferencias.avisado) return false
      try {
        guardar({ avisado: true })
      } catch {
        // Sem gravar, o aviso só aparece de novo na próxima vez.
      }
      return true
    },
  }
}

module.exports = { criarSegundoPlano, OCULTO }
