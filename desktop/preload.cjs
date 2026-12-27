const { contextBridge, ipcRenderer } = require('electron')

// Síncrono de propósito: a tela só mostra como salvo o que já está no disco.
function saves(acao, ...valores) {
  const { erro, valor } = ipcRenderer.sendSync('saves', acao, ...valores)
  if (erro) throw new Error(erro)
  return valor
}
async function pedir(canal, ...valores) {
  const resposta = await ipcRenderer.invoke(canal, ...valores)
  if (resposta.erro) throw new Error(resposta.erro)
  return resposta.valor
}
const local = (acao, valor) => pedir('local', acao, valor)

contextBridge.exposeInMainWorld('controlsLife', {
  armazenamento: {
    chaves: () => saves('chaves'),
    ler: (chave) => saves('ler', chave),
    gravar: (chave, texto) => saves('gravar', chave, texto),
    remover: (chave) => saves('remover', chave),
  },
  local: {
    obter: () => local('obter'),
    aviso: () => local('aviso'),
    escolher: () => local('escolher'),
    mudar: (pasta) => local('mudar', pasta),
    abrirPasta: () => local('abrirPasta'),
  },
  focar: () => ipcRenderer.send('focar'),
  segundoPlano: {
    obter: () => pedir('segundo-plano', 'obter'),
    mudar: (mudanca) => pedir('segundo-plano', 'mudar', mudanca),
  },
  atualizacao: {
    obter: () => pedir('atualizacao', 'obter'),
    pronto: () => pedir('atualizacao', 'pronto'),
    verificar: () => pedir('atualizacao', 'verificar'),
    atualizar: () => pedir('atualizacao', 'atualizar'),
    cancelar: () => pedir('atualizacao', 'cancelar'),
    mudarAtiva: (ativa) => pedir('atualizacao', 'mudarAtiva', ativa),
    aoMudar: (ouvinte) => {
      const ouvir = (_evento, estado) => ouvinte(estado)
      ipcRenderer.on('atualizacao-mudou', ouvir)
      return () => ipcRenderer.removeListener('atualizacao-mudou', ouvir)
    },
  },
  ponto: {
    mostrar: (ponto) => ipcRenderer.send('ponto', ponto),
    aoBater: (ouvinte) => {
      const ouvir = () => ouvinte()
      ipcRenderer.on('bater-ponto', ouvir)
      return () => ipcRenderer.removeListener('bater-ponto', ouvir)
    },
  },
})
