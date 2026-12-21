// Gera desktop/icone.ico a partir de frontend/public/favicon.svg, usando o Chromium do Electron.
// Uso: npx electron tools/gerar-icone.cjs
const { app, BrowserWindow } = require('electron')
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const svg = readFileSync(join(__dirname, '..', 'frontend', 'public', 'favicon.svg'), 'utf8')
const tamanhos = [256, 128, 64, 48, 32, 24, 16]

// ICO com imagens PNG dentro (aceito pelo Windows Vista em diante e pelo electron-builder).
function montarIco(pngs) {
  const cabecalho = Buffer.alloc(6)
  cabecalho.writeUInt16LE(0, 0); cabecalho.writeUInt16LE(1, 2); cabecalho.writeUInt16LE(pngs.length, 4)
  const entradas = []
  let deslocamento = 6 + 16 * pngs.length
  for (const { tamanho, dados } of pngs) {
    const entrada = Buffer.alloc(16)
    entrada.writeUInt8(tamanho >= 256 ? 0 : tamanho, 0); entrada.writeUInt8(tamanho >= 256 ? 0 : tamanho, 1)
    entrada.writeUInt16LE(1, 4); entrada.writeUInt16LE(32, 6)
    entrada.writeUInt32LE(dados.length, 8); entrada.writeUInt32LE(deslocamento, 12)
    deslocamento += dados.length
    entradas.push(entrada)
  }
  return Buffer.concat([cabecalho, ...entradas, ...pngs.map(p => p.dados)])
}

app.whenReady().then(async () => {
  // Desenha o SVG num canvas de cada tamanho dentro de uma janela oculta.
  const janela = new BrowserWindow({ show: false })
  await janela.loadURL('data:text/html;charset=utf-8,<html><body></body></html>')
  const pngs = []
  for (const tamanho of tamanhos) {
    const dataUrl = await janela.webContents.executeJavaScript(`new Promise((ok, falha) => {
      const imagem = new Image()
      imagem.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = ${tamanho}
        canvas.getContext('2d').drawImage(imagem, 0, 0, ${tamanho}, ${tamanho})
        ok(canvas.toDataURL('image/png'))
      }
      imagem.onerror = () => falha(new Error('SVG inválido'))
      imagem.src = ${JSON.stringify('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))}
    })`)
    pngs.push({ tamanho, dados: Buffer.from(dataUrl.split(',')[1], 'base64') })
  }
  janela.destroy()
  writeFileSync(join(__dirname, '..', 'desktop', 'icone.ico'), montarIco(pngs))
  console.log('desktop/icone.ico gerado com ' + pngs.length + ' tamanhos.')
  app.quit()
}).catch(erro => { console.error(erro); app.exit(1) })
