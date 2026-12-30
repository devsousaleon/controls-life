/** Gera dist/notas.md, a descrição da Release da versão atual, a partir das notas que o programa mostra. */
const { mkdirSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const notas = require('../frontend/src/app/notas/notas.json')

const emMarkdown = ({ grupos }) =>
  grupos.map(({ area, itens }) => [`## ${area}`, '', ...itens.map((item) => `- ${item}`)].join('\n')).join('\n\n') + '\n'

if (require.main === module) {
  const { version } = require('../package.json')
  const atual = notas.find(({ versao }) => versao === version)
  if (!atual) throw new Error(`Escreva as notas da versão ${version} em frontend/src/app/notas/notas.json.`)
  const pasta = join(__dirname, '..', 'dist')
  mkdirSync(pasta, { recursive: true })
  writeFileSync(join(pasta, 'notas.md'), emMarkdown(atual), 'utf8')
  console.log(`Notas da versão ${version} em dist/notas.md`)
}

module.exports = { emMarkdown }
