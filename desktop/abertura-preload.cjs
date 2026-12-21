const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('controlsLifeAbertura', {
  estado: () => ipcRenderer.invoke('abertura:estado'),
  observar: callback => { const ouvinte = (_event, valor) => callback(valor); ipcRenderer.on('abertura:estado', ouvinte); return () => ipcRenderer.removeListener('abertura:estado', ouvinte) },
  fechar: () => ipcRenderer.send('abertura:fechar'),
  pular: () => ipcRenderer.send('abertura:pular'),
  tentar: () => ipcRenderer.send('abertura:tentar'),
})
