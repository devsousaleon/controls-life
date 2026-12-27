const { test } = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const fs = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { criarOpcoes, criarSegundoPlano } = require('../segundo-plano.cjs')

function cenario(t, atalhoLivre = true) {
  const pasta = fs.mkdtempSync(join(tmpdir(), 'controlslife-teste-'))
  t.after(() => fs.rmSync(pasta, { recursive: true, force: true }))
  const feito = { avisos: 0, batidas: 0, menu: [], escondida: 0, bandejas: 0 }
  class Tray extends EventEmitter {
    constructor() { super(); feito.bandejas++ }
    setToolTip() {}
    setContextMenu(menu) { feito.menu = menu }
    destroy() { feito.bandejas-- }
  }
  const app = Object.assign(new EventEmitter(), { quit() { app.emit('before-quit') } })
  const electron = {
    app, Tray,
    globalShortcut: { register: () => atalhoLivre, unregister() {}, unregisterAll() {} },
    Menu: { buildFromTemplate: (itens) => itens },
    nativeImage: { createFromPath: () => ({ resize: () => null }) },
    Notification: class { show() { feito.avisos++ } },
  }
  const plano = criarSegundoPlano({ electron, pasta, icone: '', nome: 'X', abrir() {}, baterPonto: () => feito.batidas++ })
  const janela = Object.assign(new EventEmitter(), { hide: () => feito.escondida++ })
  plano.aplicar()
  plano.acompanhar(janela)
  const fechar = () => {
    let segurou = false
    janela.emit('close', { preventDefault: () => { segurou = true } })
    return segurou
  }
  return { pasta, feito, app, plano, janela, fechar }
}

test('fechar esconde na bandeja e avisa só na primeira vez; sair encerra', (t) => {
  const { feito, app, fechar } = cenario(t)
  assert.equal(fechar(), true)
  assert.equal(fechar(), true)
  assert.deepEqual([feito.escondida, feito.avisos], [2, 1])
  app.quit()
  assert.equal(fechar(), false)
})
test('não segura o desligamento do Windows', (t) => {
  const { janela, fechar } = cenario(t)
  janela.emit('query-session-end')
  assert.equal(fechar(), false)
})
test('sem bandeja, fechar encerra, e a escolha fica salva', (t) => {
  const { pasta, feito, plano, fechar } = cenario(t)
  assert.deepEqual(plano.mudar({ bandeja: false }), { bandeja: false, atalho: true, atalhoOcupado: false })
  assert.equal(feito.bandejas, 0)
  assert.equal(fechar(), false)
  assert.equal(criarOpcoes(pasta).ler().bandeja, false)
})
test('o menu acompanha o ponto e só bate quando há o que bater', (t) => {
  const { feito, plano } = cenario(t)
  plano.mostrarPonto({ resumo: '5h12 trabalhadas', acao: 'Registrar saída' })
  const item = feito.menu.find((i) => i.label === 'Registrar saída')
  assert.equal(item.enabled, true)
  item.click()
  assert.equal(feito.batidas, 1)
  plano.mostrarPonto({ resumo: 'Jornada encerrada', acao: null })
  assert.equal(feito.menu.find((i) => i.label === 'Bater ponto').enabled, false)
})
test('conta quando o atalho está ocupado, e recusa opções desconhecidas', (t) => {
  const { pasta, plano } = cenario(t, false)
  assert.equal(plano.obter().atalhoOcupado, true)
  assert.throws(() => plano.mudar({ outra: true }))
  assert.throws(() => plano.mudar({ bandeja: 'sim' }))
  fs.writeFileSync(join(pasta, 'segundo-plano.json'), '{')
  assert.equal(plano.obter().bandeja, true)
})
