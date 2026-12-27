const { contextBridge, ipcRenderer } = require('electron')

// Síncrono de propósito: a tela só mostra como salvo o que já está no disco.
function saves(acao, ...valores) {
  const { erro, valor } = ipcRenderer.sendSync('saves', acao, ...valores)
  if (erro) throw new Error(erro)
  return valor
}
async function pedir(canal, acao, valor) {
  const resposta = await ipcRenderer.invoke(canal, acao, valor)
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
  segundoPlano: {
    obter: () => pedir('segundo-plano', 'obter'),
    mudar: (mudanca) => pedir('segundo-plano', 'mudar', mudanca),
  },
  focar: () => ipcRenderer.send('focar'),
})
