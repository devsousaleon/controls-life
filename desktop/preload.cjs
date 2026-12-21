const { contextBridge, ipcRenderer } = require('electron')

// O Electron prefixa a mensagem de erro do processo principal; a interface só precisa do texto.
async function pedir(canal, valor) {
  try { return await ipcRenderer.invoke(canal, valor) }
  catch (erro) {
    const mensagem = String(erro?.message || '').replace(/^Error invoking remote method '[^']+': /, '').replace(/^(?:UpdaterError|Error): /, '')
    throw new Error(mensagem || 'Não foi possível concluir a operação.')
  }
}

contextBridge.exposeInMainWorld('controlsLifeDesktop', {
  info: () => pedir('desktop:info'),
  pasta: {
    salva: () => pedir('pasta:salva'),
    escolher: () => pedir('pasta:escolher'),
    usar: caminho => pedir('pasta:usar', caminho),
    ler: (caminho, arquivo) => pedir('pasta:ler', { caminho, arquivo }),
    escrever: (caminho, arquivo, texto) => pedir('pasta:escrever', { caminho, arquivo, texto }),
    mostrar: caminho => pedir('pasta:mostrar', caminho),
  },
  github: {
    status: () => pedir('github:status'),
    connect: valor => pedir('github:connect', valor),
    enable: valor => pedir('github:enable', valor),
    disconnect: () => pedir('github:disconnect'),
    check: () => pedir('github:check'),
    update: () => pedir('github:update'),
    cancel: () => pedir('github:cancel'),
    subscribe: callback => {
      const ouvinte = (_event, valor) => callback(valor)
      ipcRenderer.on('github:status-changed', ouvinte)
      return () => ipcRenderer.removeListener('github:status-changed', ouvinte)
    },
  },
})
