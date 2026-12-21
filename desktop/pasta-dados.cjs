// Pasta de dados no aplicativo: o Electron não guarda a permissão da File System Access API
// entre aberturas, então a leitura e a gravação passam pelo processo principal.
const { readFile, writeFile, mkdir, rename, unlink, stat } = require('node:fs/promises')
const { basename, join, resolve } = require('node:path')
const { randomUUID } = require('node:crypto')

// Só os arquivos do próprio sistema: o principal e as cópias de arquivo danificado.
const nomePermitido = /^controls-life(?:\.[A-Za-z0-9-]{1,60})?\.json$/
const parseJson = raw => JSON.parse(raw.replace(/^\uFEFF/, ''))

async function trocarComRepeticao(de, para) {
  // No Windows, antivírus, indexador e OneDrive podem segurar o arquivo por instantes.
  for (let tentativa = 0; ; tentativa++) {
    try { return await rename(de, para) }
    catch (erro) { if (tentativa >= 8 || !['EPERM', 'EBUSY', 'EACCES'].includes(erro?.code)) throw erro; await new Promise(r => setTimeout(r, 120 * (tentativa + 1))) }
  }
}

function createPastaDados(profile) {
  const configuracao = join(profile, 'data', 'pasta.json')
  // Pastas que a interface pode usar: a salva e as escolhidas nesta sessão pelo seletor do Windows.
  const liberadas = new Set()
  const chave = caminho => resolve(caminho).toLowerCase()

  function conferir(caminho, arquivo) {
    if (typeof caminho !== 'string' || !liberadas.has(chave(caminho))) throw new Error('Pasta não liberada.')
    if (typeof arquivo !== 'string' || !nomePermitido.test(arquivo)) throw new Error('Arquivo não permitido.')
    return join(resolve(caminho), arquivo)
  }
  const descrever = caminho => ({ caminho: resolve(caminho), nome: basename(resolve(caminho)) || resolve(caminho) })

  return {
    async salva() {
      try {
        const valor = parseJson(await readFile(configuracao, 'utf8'))
        if (typeof valor.caminho !== 'string' || !valor.caminho) return null
        liberadas.add(chave(valor.caminho))
        return descrever(valor.caminho)
      } catch { return null }
    },
    liberar(caminho) { liberadas.add(chave(caminho)); return descrever(caminho) },
    async usar(caminho) {
      if (typeof caminho !== 'string' || !liberadas.has(chave(caminho))) throw new Error('Pasta não liberada.')
      await mkdir(join(profile, 'data'), { recursive: true })
      const temporario = configuracao + '.' + randomUUID() + '.tmp'
      try { await writeFile(temporario, JSON.stringify({ caminho: resolve(caminho) }, null, 2)); await trocarComRepeticao(temporario, configuracao) }
      finally { await unlink(temporario).catch(() => {}) }
    },
    async ler({ caminho, arquivo }) {
      const alvo = conferir(caminho, arquivo)
      const info = await stat(resolve(caminho)).catch(() => null)
      if (!info?.isDirectory()) throw new Error('A pasta não foi encontrada. Ela pode ter sido movida ou apagada.')
      try {
        const [texto, dados] = await Promise.all([readFile(alvo, 'utf8'), stat(alvo)])
        return { texto: texto.replace(/^\uFEFF/, ''), versao: dados.mtimeMs }
      } catch (erro) { if (erro.code === 'ENOENT') return null; throw erro }
    },
    async escrever({ caminho, arquivo, texto }) {
      const alvo = conferir(caminho, arquivo)
      if (typeof texto !== 'string' || texto.length > 200 * 1024 * 1024) throw new Error('Conteúdo inválido.')
      // Grava num temporário ao lado e troca no fim: uma falha no meio não estraga o original.
      const temporario = join(resolve(caminho), '.' + arquivo + '.' + randomUUID() + '.tmp')
      try { await writeFile(temporario, texto, 'utf8'); await trocarComRepeticao(temporario, alvo) }
      finally { await unlink(temporario).catch(() => {}) }
      return (await stat(alvo)).mtimeMs
    },
  }
}

module.exports = { createPastaDados, nomePermitido }
