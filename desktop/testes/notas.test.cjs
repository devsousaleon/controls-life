const { test } = require('node:test')
const assert = require('node:assert/strict')
const { version } = require('../../package.json')
const notas = require('../../frontend/src/app/notas/notas.json')
const { emMarkdown } = require('../../ferramentas/notas.cjs')

test('a versão atual tem notas e é a primeira da lista', () => {
  assert.equal(notas[0].versao, version, 'Escreva as notas da versão em frontend/src/app/notas/notas.json')
})

test('gera a descrição da Release', () => {
  assert.equal(emMarkdown({ grupos: [{ area: 'A', itens: ['um', 'dois'] }, { area: 'B', itens: ['três'] }] }), '## A\n\n- um\n- dois\n\n## B\n\n- três\n')
})
