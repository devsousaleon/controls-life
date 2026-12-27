const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const locais = require('../local-dos-dados.cjs')
const { criarSaves } = require('../saves.cjs')
const { criarSegundoPlano, OCULTO } = require('../segundo-plano.cjs')

const FINANCAS = 'controls-life:financas'
function cenario(t) {
  const raiz = fs.mkdtempSync(join(tmpdir(), 'controlslife-teste-'))
  t.after(() => fs.rmSync(raiz, { recursive: true, force: true }))
  const appData = join(raiz, 'AppData')
  const padrao = join(appData, 'ControlsLife')
  criarSaves(padrao).gravar(FINANCAS, '{"n":1}')
  fs.mkdirSync(join(padrao, 'Local Storage'))
  fs.writeFileSync(join(padrao, 'Local Storage', 'tema'), 'escuro')
  return { raiz, appData, padrao, escolhida: join(raiz, 'Meus dados é aqui') }
}
const conferir = (pasta) => {
  assert.equal(criarSaves(pasta).ler(FINANCAS), '{"n":1}')
  assert.equal(fs.readFileSync(join(pasta, 'Local Storage', 'tema'), 'utf8'), 'escuro')
}
const outraUnidade = () => { throw Object.assign(new Error('EXDEV'), { code: 'EXDEV' }) }
function appFalso(primeira = true) {
  const caminhos = {}
  return { caminhos, setPath: (n, v) => { caminhos[n] = v }, requestSingleInstanceLock: () => primeira, releaseSingleInstanceLock() {} }
}

test('cada módulo tem o seu arquivo, e as cópias também', (t) => {
  const { raiz } = cenario(t)
  const saves = criarSaves(raiz)
  assert.deepEqual(saves.chaves(), [])
  assert.equal(saves.ler(FINANCAS), null)
  const chaves = [FINANCAS, 'controls-life:ponto', 'controls-life:rotina', 'controls-life:rotina:corrompido', 'controls-life:rotina:corrompido:2']
  chaves.forEach((c) => saves.gravar(c, c))
  assert.deepEqual(fs.readdirSync(saves.diretorio).sort(), ['financas.json', 'ponto.json', 'rotina.corrompido.2.json', 'rotina.corrompido.json', 'rotina.json'])
  assert.deepEqual(saves.chaves().sort(), chaves)
  chaves.forEach((c) => assert.equal(saves.ler(c), c))
  saves.remover(FINANCAS)
  assert.equal(saves.ler(FINANCAS), null)
})
test('recusa nomes fora do padrão e não confunde falha de leitura com save vazio', (t) => {
  const { raiz } = cenario(t)
  const saves = criarSaves(raiz)
  for (const c of ['../x', 'controls-life:../x', 'controls-life:a:b', '', null]) assert.throws(() => saves.gravar(c, ''))
  fs.mkdirSync(join(saves.diretorio, 'financas.json'), { recursive: true })
  assert.throws(() => saves.ler(FINANCAS))
  assert.throws(() => saves.gravar(FINANCAS, '{}'))
  assert.deepEqual(fs.readdirSync(saves.diretorio), ['financas.json'])
})

for (const [nome, renomear] of [['mesma unidade', undefined], ['outra unidade', outraUnidade]]) {
  test(`leva a pasta inteira e volta: ${nome}`, (t) => {
    const { appData, padrao, escolhida } = cenario(t)
    const destino = join(escolhida, 'ControlsLife')
    assert.deepEqual(locais.pedirMudanca({ appData, valor: escolhida }), { mudou: true, pasta: destino })
    conferir(padrao)
    const resultado = locais.concluirMudanca(appData, renomear)
    assert.deepEqual(resultado, { pasta: destino, mudou: true, sobrou: false })
    conferir(destino)
    assert(!fs.existsSync(padrao))
    assert.deepEqual(fs.readdirSync(escolhida), ['ControlsLife'])
    const app = appFalso()
    assert.equal(locais.prepararPasta(app, appData).pasta, destino)
    assert.deepEqual(app.caminhos, { userData: destino, sessionData: destino })

    fs.writeFileSync(join(escolhida, 'pessoal.txt'), 'meu')
    assert(locais.pedirMudanca({ appData, valor: '  ' }).mudou)
    assert.equal(locais.concluirMudanca(appData, renomear).pasta, padrao)
    conferir(padrao)
    assert.deepEqual(fs.readdirSync(escolhida), ['pessoal.txt'])
    assert(!fs.existsSync(locais.arquivoDeConfiguracao(appData)))
  })
}
test('recusa destinos inválidos ou ocupados sem mudar nada', (t) => {
  const { raiz, appData, padrao, escolhida } = cenario(t)
  criarSaves(join(escolhida, 'ControlsLife')).gravar(FINANCAS, 'outro')
  fs.writeFileSync(join(raiz, 'arquivo'), '')
  for (const valor of ['relativa', join(padrao, 'data'), escolhida, join(raiz, 'arquivo'), null]) {
    assert.throws(() => locais.pedirMudanca({ appData, valor }), undefined, String(valor))
  }
  assert.throws(() => locais.pedirMudanca({ appData, valor: join(raiz, 'app', 'x'), proibidas: [join(raiz, 'app')] }), /aplicativo/)
  assert.equal(locais.pedirMudanca({ appData, valor: appData }).mudou, false)
  assert(!fs.existsSync(locais.arquivoDeConfiguracao(appData)))
  conferir(padrao)
})
test('se a cópia falhar, continua na pasta anterior', (t) => {
  const { raiz, appData, padrao, escolhida } = cenario(t)
  fs.mkdirSync(join(raiz, 'fora'))
  fs.symlinkSync(join(raiz, 'fora'), join(padrao, 'vinculo'), 'junction')
  locais.pedirMudanca({ appData, valor: escolhida })
  const resultado = locais.concluirMudanca(appData, outraUnidade)
  assert.equal(resultado.pasta, padrao)
  assert(resultado.falhou)
  conferir(padrao)
  assert.deepEqual(fs.readdirSync(escolhida), [])
  assert(!fs.existsSync(locais.arquivoDeConfiguracao(appData)))
})
test('mudança interrompida depois da transferência termina na próxima abertura', (t) => {
  const { appData, padrao, escolhida } = cenario(t)
  locais.pedirMudanca({ appData, valor: escolhida })
  const { id } = locais.lerConfiguracao(appData).pendente
  const destino = join(escolhida, 'ControlsLife')
  fs.writeFileSync(join(padrao, 'mudanca-de-local.json'), JSON.stringify({ id }))
  fs.renameSync(padrao, destino)
  assert.equal(locais.prepararPasta(appFalso(), appData).pasta, destino)
  conferir(destino)
})
test('unidade desconectada ou configuração ilegível avisa em vez de abrir vazio', (t) => {
  const { appData, escolhida } = cenario(t)
  locais.pedirMudanca({ appData, valor: escolhida })
  locais.concluirMudanca(appData)
  fs.renameSync(escolhida, `${escolhida} fora`)
  assert.equal(locais.prepararPasta(appFalso(), appData).erro, true)
  assert(!fs.existsSync(escolhida))
  fs.writeFileSync(locais.arquivoDeConfiguracao(appData), '{')
  assert.equal(locais.prepararPasta(appFalso(), appData).erro, true)
})
test('não move nada com outra janela aberta', (t) => {
  const { appData, padrao, escolhida } = cenario(t)
  locais.pedirMudanca({ appData, valor: escolhida })
  assert(locais.prepararPasta(appFalso(false), appData).segundaJanela)
  conferir(padrao)
  assert(locais.lerConfiguracao(appData).pendente)
})
test('segundo plano: lembra a escolha, avisa uma vez e só inicia com o Windows quando instalado', (t) => {
  const { padrao } = cenario(t)
  let registrado = null
  const app = (isPackaged) => ({
    isPackaged,
    getLoginItemSettings: () => ({ openAtLogin: Boolean(registrado?.openAtLogin) }),
    setLoginItemSettings: (v) => { registrado = v },
  })
  const dev = criarSegundoPlano(app(false), padrao)
  assert.deepEqual(dev.obter(), { bandeja: true, iniciar: null })
  assert.equal(dev.precisaAvisar(), true)
  assert.equal(dev.precisaAvisar(), false)
  dev.mudar({ iniciar: true })
  assert.equal(registrado, null)
  assert.equal(dev.mudar({ bandeja: false }).bandeja, false)

  const instalado = criarSegundoPlano(app(true), padrao)
  assert.deepEqual(instalado.obter(), { bandeja: false, iniciar: false })
  assert.equal(instalado.precisaAvisar(), false)
  assert.deepEqual(instalado.mudar({ iniciar: true }), { bandeja: false, iniciar: true })
  assert.deepEqual(registrado, { openAtLogin: true, args: [OCULTO] })

  fs.writeFileSync(join(padrao, 'segundo-plano.json'), '{')
  assert.equal(criarSegundoPlano(app(false), padrao).obter().bandeja, true)
})
