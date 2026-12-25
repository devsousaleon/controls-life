/** Um arquivo JSON por módulo, em <pasta dos dados>\data. */
const { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { randomUUID } = require('node:crypto')

const CHAVE = /^controls-life:([a-z]+)(?::(corrompido)(?::(\d+))?)?$/
const ARQUIVO = /^([a-z]+)(?:\.(corrompido)(?:\.(\d+))?)?\.json$/

/** "controls-life:financas" fica em financas.json; cópias, em financas.corrompido.json. */
function arquivoDaChave(chave) {
  const partes = typeof chave === 'string' && CHAVE.exec(chave)
  if (!partes) throw new Error('Nome de save inválido.')
  return `${partes.slice(1).filter(Boolean).join('.')}.json`
}
function chaveDoArquivo(nome) {
  const partes = ARQUIVO.exec(nome)
  return partes && ['controls-life', ...partes.slice(1).filter(Boolean)].join(':')
}

// No Windows, antivírus e indexador podem segurar o arquivo por instantes.
function trocarArquivo(de, para) {
  for (let tentativa = 0; ; tentativa++) {
    try {
      return renameSync(de, para)
    } catch (erro) {
      if (tentativa >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(erro.code)) throw erro
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * (tentativa + 1))
    }
  }
}

function criarSaves(pasta) {
  const diretorio = join(pasta, 'data')
  return {
    diretorio,
    chaves() {
      try {
        return readdirSync(diretorio).map(chaveDoArquivo).filter(Boolean)
      } catch (erro) {
        if (erro.code === 'ENOENT') return []
        throw erro
      }
    },
    /** null só quando o arquivo não existe. Outra falha lança, para nunca parecer que está vazio. */
    ler(chave) {
      try {
        return readFileSync(join(diretorio, arquivoDaChave(chave)), 'utf8').replace(/^\uFEFF/, '')
      } catch (erro) {
        if (erro.code === 'ENOENT') return null
        throw erro
      }
    },
    /** Grava em um arquivo temporário e troca: uma queda de energia não deixa o save pela metade. */
    gravar(chave, texto) {
      if (typeof texto !== 'string') throw new Error('Conteúdo inválido.')
      const arquivo = join(diretorio, arquivoDaChave(chave))
      const temporario = `${arquivo}.${randomUUID()}.tmp`
      mkdirSync(diretorio, { recursive: true })
      try {
        writeFileSync(temporario, texto, { encoding: 'utf8', flush: true })
        trocarArquivo(temporario, arquivo)
      } finally {
        rmSync(temporario, { force: true })
      }
    },
    remover: (chave) => rmSync(join(diretorio, arquivoDaChave(chave)), { force: true }),
  }
}

module.exports = { criarSaves }
