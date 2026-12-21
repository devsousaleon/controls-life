// Testes do lado desktop. Uso: npm run test:desktop
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { mkdtemp, readFile, readdir, rm } = require('node:fs/promises')
const { join } = require('node:path')
const { tmpdir } = require('node:os')
const contract = require('../desktop/update-contract.cjs')
const { createPastaDados } = require('../desktop/pasta-dados.cjs')

async function pastaTemporaria() {
  const raiz = await mkdtemp(join(tmpdir(), 'controls-life-teste-'))
  return { raiz, limpar: () => rm(raiz, { recursive: true, force: true }) }
}

test('versões e repositório da Release', () => {
  assert.equal(contract.version('v1.2.3'), '1.2.3')
  assert.throws(() => contract.version('1.2'))
  assert.throws(() => contract.version('v1.2.3-beta'))
  assert.equal(contract.newer('1.10.0', '1.9.9'), true)
  assert.equal(contract.newer('1.0.0', '1.0.0'), false)
  assert.equal(contract.repository('https://github.com/devsousaleon/controls-life.git'), 'devsousaleon/controls-life')
  assert.throws(() => contract.repository('https://gitlab.com/a/b'))
})

test('manifesto precisa bater com o executável publicado', () => {
  const sha256 = 'a'.repeat(64)
  const asset = { id: 7, name: contract.EXE_NAME, size: 5000, state: 'uploaded' }
  const valor = { schemaVersion: 1, appId: contract.APP_ID, version: '1.0.1', target: 'portable', platform: 'win32', arch: 'x64', file: contract.EXE_NAME, size: 5000, sha256 }
  assert.equal(contract.manifest(valor, 'v1.0.1', asset).assetId, 7)
  assert.throws(() => contract.manifest({ ...valor, size: 4999 }, 'v1.0.1', asset))
  assert.throws(() => contract.manifest(valor, 'v1.0.2', asset))
  assert.throws(() => contract.manifest(valor, 'v1.0.1', { ...asset, digest: 'sha256:' + 'b'.repeat(64) }))
})

test('pasta de dados: só lê e grava em pasta liberada', async () => {
  const { raiz, limpar } = await pastaTemporaria()
  try {
    const perfil = join(raiz, 'perfil'), dados = join(raiz, 'Meus dados')
    const pasta = createPastaDados(perfil)
    await assert.rejects(pasta.ler({ caminho: dados, arquivo: 'controls-life.json' }), /não liberada/)
    pasta.liberar(dados)
    await require('node:fs/promises').mkdir(dados)
    assert.equal(await pasta.ler({ caminho: dados, arquivo: 'controls-life.json' }), null)
    const versao = await pasta.escrever({ caminho: dados, arquivo: 'controls-life.json', texto: '{"app":"controls-life"}' })
    assert.ok(versao > 0)
    assert.deepEqual(await pasta.ler({ caminho: dados, arquivo: 'controls-life.json' }), { texto: '{"app":"controls-life"}', versao })
    // Não sobra temporário na pasta.
    assert.deepEqual(await readdir(dados), ['controls-life.json'])
    await assert.rejects(pasta.escrever({ caminho: dados, arquivo: '../fora.json', texto: '' }), /não permitido/)
    await assert.rejects(pasta.escrever({ caminho: dados, arquivo: 'outro.txt', texto: '' }), /não permitido/)
    await pasta.escrever({ caminho: dados, arquivo: 'controls-life.danificado-20261220-101010.json', texto: 'x' })
  } finally { await limpar() }
})

test('pasta de dados: a escolhida fica salva para a próxima abertura', async () => {
  const { raiz, limpar } = await pastaTemporaria()
  try {
    const perfil = join(raiz, 'perfil'), dados = join(raiz, 'Dados')
    const primeira = createPastaDados(perfil)
    assert.equal(await primeira.salva(), null)
    await assert.rejects(primeira.usar(dados), /não liberada/)
    primeira.liberar(dados)
    await primeira.usar(dados)
    assert.equal(JSON.parse(await readFile(join(perfil, 'data', 'pasta.json'), 'utf8')).caminho, dados)
    const segunda = createPastaDados(perfil)
    assert.deepEqual(await segunda.salva(), { caminho: dados, nome: 'Dados' })
    // A pasta salva fica liberada sem passar pelo seletor de novo.
    assert.equal(await segunda.ler({ caminho: dados, arquivo: 'controls-life.json' }).catch(e => e.message), 'A pasta não foi encontrada. Ela pode ter sido movida ou apagada.')
  } finally { await limpar() }
})
