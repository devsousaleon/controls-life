const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createHash, randomUUID } = require('node:crypto')
const fs = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { criarAtualizador, lerPublicacao, lerVersao, maisNova } = require('../atualizador.cjs')

const pacote = Buffer.alloc(5000, 'instalador')
const resumo = createHash('sha256').update(pacote).digest('hex')
const publicacao = (versao, arquivo = {}) => ({
  tag_name: versao,
  assets: [{
    name: 'ControlsLife-Setup.exe', state: 'uploaded', size: pacote.length, digest: `sha256:${resumo}`,
    browser_download_url: `https://github.com/devsousaleon/controls-life/releases/download/${versao}/ControlsLife-Setup.exe`, ...arquivo,
  }],
})

function cenario(t, { dados = publicacao('0.2.0'), corpo = pacote, ...opcoes } = {}) {
  const pasta = fs.mkdtempSync(join(tmpdir(), 'controlslife-teste-'))
  t.after(() => fs.rmSync(pasta, { recursive: true, force: true }))
  const feito = { pedidos: [], instaladas: [], fases: [] }
  const github = { dados, corpo }
  const abrir = (mais) => criarAtualizador({
    pasta, versao: '0.1.0', instalado: true,
    pedir: async (url) => {
      feito.pedidos.push(url)
      if (github.fora) throw new Error('sem internet')
      if (url.startsWith('https://api.')) return github.dados ? Response.json(github.dados) : new Response('{}', { status: 404 })
      return new Response(github.corpo)
    },
    instalar: async (baixada, comOpcoes) => { feito.instaladas.push([baixada, comOpcoes]) },
    aoMudar: ({ fase }) => { if (feito.fases.at(-1) !== fase) feito.fases.push(fase) },
    ...opcoes, ...mais,
  })
  const raiz = join(pasta, 'atualizacoes')
  const pastas = () => fs.readdirSync(raiz).filter((nome) => nome.length === 36)
  return { abrir, feito, github, raiz, pastas }
}

test('versões e publicações', () => {
  assert.equal(lerVersao('v1.2.3'), '1.2.3')
  for (const ruim of ['1.2', '1.2.3-beta', '01.2.3', '', null]) assert.equal(lerVersao(ruim), null)
  assert(maisNova('0.10.0', '0.9.9') && maisNova('1.0.0', '0.9.9'))
  assert(!maisNova('0.1.0', '0.1.0') && !maisNova('0.1.9', '0.2.0'))
  assert.equal(lerPublicacao({ ...publicacao('0.2.0'), prerelease: true }), null)
  assert.equal(lerPublicacao({ tag_name: '0.2.0', assets: [] }).instalador, null)
  for (const ruim of [{ digest: null }, { size: 10 }, { browser_download_url: 'https://example.com/x.exe' }]) {
    assert.throws(() => lerPublicacao(publicacao('0.2.0', ruim)), /conferido/)
  }
})

test('baixa sozinho, espera a próxima abertura e instala sem usar a internet', async (t) => {
  const { abrir, feito } = cenario(t)
  const primeiro = abrir()
  await primeiro.verificarSozinho()
  assert.equal(primeiro.obter().fase, 'pronta')
  assert.deepEqual(feito.fases, ['verificando', 'disponivel', 'baixando', 'pronta'])
  assert.equal(feito.instaladas.length, 0)
  await primeiro.verificarSozinho()
  assert.equal(feito.pedidos.length, 2)

  assert.equal(await abrir().instalarBaixada({ oculto: true }), true)
  assert.equal(feito.pedidos.length, 2)
  const [[baixada, opcoes]] = feito.instaladas
  assert.equal(baixada.versao, '0.2.0')
  assert.deepEqual(fs.readFileSync(baixada.arquivo), pacote)
  assert.deepEqual(opcoes, { oculto: true })
  // Se a instalação for interrompida, ela não se repete a cada abertura.
  assert.equal(await abrir().instalarBaixada({}), false)
})

test('as notas da versão nova chegam à tela e continuam depois de reabrir', async (t) => {
  const { abrir, github } = cenario(t, { dados: { ...publicacao('0.2.0'), body: '- Novidade' } })
  const primeiro = abrir()
  assert.equal((await primeiro.verificar()).notas, '- Novidade')
  await primeiro.verificarSozinho()
  const outro = abrir({ tentativa: randomUUID() })
  assert.equal(await outro.instalarBaixada({}), false)
  assert.deepEqual([outro.obter().fase, outro.obter().notas], ['pronta', '- Novidade'])
  github.dados = null
  assert.equal((await outro.verificar()).notas, '')
  assert.equal(lerPublicacao(publicacao('0.2.0')).instalador.notas, '')
  assert.equal(lerPublicacao({ ...publicacao('0.2.0'), body: 'x'.repeat(20_000) }).instalador.notas.length, 10_000)
})

test('atualizar agora faz tudo de uma vez', async (t) => {
  const { abrir, feito } = cenario(t)
  assert.equal((await abrir().atualizar()).fase, 'instalando')
  assert.equal(feito.instaladas.length, 1)
})

test('não oferece versão igual, antiga ou sem instalador', async (t) => {
  const { abrir, github } = cenario(t)
  const atualizador = abrir()
  for (const dados of [publicacao('0.1.0'), publicacao('0.0.9'), null, { tag_name: '0.2.0', assets: [] }]) {
    github.dados = dados
    const { fase, novaVersao } = await atualizador.verificar()
    assert.deepEqual([fase, novaVersao], ['atual', null])
  }
})

test('descarta download alterado, incompleto ou maior', async (t) => {
  const { abrir, feito, github, pastas } = cenario(t)
  const atualizador = abrir()
  for (const corpo of [Buffer.alloc(5000, 'x'), pacote.subarray(1), Buffer.concat([pacote, pacote])]) {
    github.corpo = corpo
    assert.equal((await atualizador.atualizar()).fase, 'erro')
    assert.deepEqual(pastas(), [])
  }
  assert.equal(feito.instaladas.length, 0)
})

test('um arquivo trocado depois do download não é instalado', async (t) => {
  const { abrir, feito, raiz, pastas } = cenario(t)
  await abrir().verificarSozinho()
  fs.writeFileSync(join(raiz, pastas()[0], 'download.exe'), Buffer.alloc(5000, 'x'))
  assert.equal(await abrir().instalarBaixada({}), false)
  assert.equal(feito.instaladas.length, 0)
  assert.deepEqual(pastas(), [])
})

test('sem internet, mantém o que já foi baixado', async (t) => {
  const { abrir, github } = cenario(t)
  const atualizador = abrir()
  await atualizador.verificarSozinho()
  github.fora = true
  assert.match((await atualizador.verificar()).mensagem, /internet/)
  assert.equal(await abrir().instalarBaixada({}), true)
})

test('cancelar o download não deixa arquivos nem impede tentar de novo', async (t) => {
  const { abrir, github, pastas } = cenario(t)
  const atualizador = abrir()
  github.corpo = new ReadableStream({
    start(c) { c.enqueue(pacote.subarray(0, 100)) },
    pull(c) { return new Promise((ok) => setTimeout(() => { atualizador.cancelar(); c.enqueue(pacote.subarray(100)); c.close(); ok() }, 20)) },
  })
  assert.equal((await atualizador.atualizar()).fase, 'cancelada')
  assert.deepEqual(pastas(), [])
  github.corpo = pacote
  assert.equal((await atualizador.atualizar()).fase, 'instalando')
})

test('versão que falhou só é tentada de novo a pedido, e uma mais nova volta a ser automática', async (t) => {
  const { abrir, feito, github, raiz, pastas } = cenario(t)
  const falha = randomUUID()
  fs.mkdirSync(join(raiz, falha), { recursive: true })
  fs.mkdirSync(join(raiz, randomUUID()))
  fs.writeFileSync(join(raiz, 'ultimo-resultado.json'), JSON.stringify({ id: falha, version: '0.2.0', status: 'failed', code: 'crashed' }))
  const atualizador = abrir()
  assert.equal(atualizador.obter().fase, 'recusada')
  // O registro da falha fica; o das tentativas mais antigas, não.
  assert.deepEqual(pastas(), [falha])
  await atualizador.verificarSozinho()
  assert.equal(atualizador.obter().fase, 'recusada')
  assert.equal(feito.pedidos.length, 1)
  assert.equal((await atualizador.atualizar()).fase, 'instalando')
  github.dados = publicacao('0.2.1')
  const depois = abrir()
  await depois.verificarSozinho()
  assert.equal(depois.obter().novaVersao, '0.2.1')
  assert.equal(depois.obter().fase, 'pronta')
})

test('desligado ou em desenvolvimento, nada acontece sozinho', async (t) => {
  const { abrir, feito } = cenario(t)
  await abrir({ instalado: false }).verificarSozinho()
  assert.equal((await abrir({ instalado: false }).atualizar()).fase, 'erro')
  abrir().mudarAtiva(false)
  const desligado = abrir()
  assert.equal(desligado.obter().ativa, false)
  await desligado.verificarSozinho()
  assert.equal(feito.pedidos.length, 0)
  assert.equal((await desligado.verificar()).fase, 'disponivel')
})
