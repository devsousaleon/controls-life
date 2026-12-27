/** Compila um instalador e programas descartáveis com o csc.exe do Windows e roda o auxiliar de verdade. */
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { execFile, spawn, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { promisify } = require('node:util')
const { REGISTRO, confirmarAbertura, estaInstalado, iniciarAuxiliar, pastaDaTentativa, prepararInstalacao, resumoDoArquivo } = require('../instalacao.cjs')

const ATUAL = '0.1.0'
const NOVA = '0.2.0'
const windows = { skip: process.platform !== 'win32' && 'só no Windows' }
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))
const apagar = (pasta) => fs.rmSync(pasta, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
async function ate(conferir, vezes = 300) {
  for (let i = 0; i < vezes; i++) {
    const valor = await conferir()
    if (valor) return valor
    await espera(100)
  }
  return null
}

const CODIGO = {
  app: `string id=null; foreach(string a in args){ if(a=="--segurar"){Thread.Sleep(60000);return 0;} if(a.StartsWith("--atualizacao-id="))id=a.Substring(17); }
    File.WriteAllText(Path.Combine(casa,"aberto-"+VERSAO+(id==null?"":"-atualizacao")), string.Join(" ",args));
    if(id==null) return 0; if(TIPO=="quebrada") return 3; if(TIPO=="fechada") return 0; if(TIPO=="travada"){ Thread.Sleep(60000); return 0; }
    File.WriteAllText(Path.Combine(casa,"perfil","atualizacoes",id,"health.json"),"{\\"id\\":\\""+id+"\\",\\"version\\":\\""+VERSAO+"\\",\\"status\\":\\"ready\\"}"); Thread.Sleep(500); return 0;`,
  setup: `File.AppendAllText(Path.Combine(casa,"instalador.log"),VERSAO+" "+string.Join(" ",args)+"\\n");
    if(File.Exists(Path.Combine(casa,"falha-"+VERSAO))) return 5;
    string pasta=Path.Combine(casa,"instalado"); Directory.CreateDirectory(pasta); Directory.CreateDirectory(Path.Combine(casa,"cache"));
    File.Copy(Path.Combine(casa,"app-"+VERSAO+".exe"),Path.Combine(pasta,"Controls Life.exe"),true);
    File.Copy(Assembly.GetExecutingAssembly().Location,Path.Combine(casa,"cache","installer.exe"),true);
    using(var chave=Registry.CurrentUser.CreateSubKey(Environment.GetEnvironmentVariable("CL_TESTE_CHAVE"))) chave.SetValue("InstallLocation",pasta); return 0;`,
}
let raiz
const exe = (nome) => join(raiz, `${nome}.exe`)
before(async () => {
  if (windows.skip) return
  raiz = fs.mkdtempSync(join(tmpdir(), 'controlslife-programas-'))
  const csc = join(process.env.SystemRoot, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe')
  const lista = [['app', ATUAL, 'atual'], ...['boa', 'quebrada', 'fechada', 'travada'].map((tipo) => ['app', NOVA, tipo]), ['setup', ATUAL, 'atual'], ['setup', NOVA, 'nova']]
  await Promise.all(lista.map(([programa, versao, tipo]) => {
    const fonte = join(raiz, `${programa}-${tipo}.cs`)
    fs.writeFileSync(fonte, `using System; using System.IO; using System.Threading; using System.Reflection; using Microsoft.Win32;
      [assembly:AssemblyProduct("Controls Life")][assembly:AssemblyInformationalVersion("${versao}")][assembly:AssemblyFileVersion("${versao}.0")]
      class P { static readonly string VERSAO="${versao}", TIPO="${tipo}"; static int Main(string[] args) { string casa=Environment.GetEnvironmentVariable("CL_TESTE_CASA"); ${CODIGO[programa]} } }`)
    return promisify(execFile)(csc, ['/nologo', '/target:winexe', `/out:${exe(`${programa}-${tipo}`)}`, fonte], { windowsHide: true })
  }))
})
after(() => raiz && apagar(raiz))

async function cenario(t, nova = 'boa') {
  const temporaria = fs.mkdtempSync(join(tmpdir(), 'controlslife-teste-'))
  const casa = join(temporaria, "com espaço, João's & $valor")
  const pasta = join(casa, 'perfil')
  const id = randomUUID()
  const destino = pastaDaTentativa(pasta, id)
  const registro = `Software\\ControlsLife-teste-${id}`
  const abertos = []
  Object.assign(process.env, { CL_TESTE_CASA: casa, CL_TESTE_CHAVE: registro })
  t.after(async () => {
    abertos.forEach((processo) => processo.kill())
    spawnSync('reg.exe', ['delete', `HKCU\\${registro}`, '/f'], { windowsHide: true })
    await espera(300)
    apagar(temporaria)
  })
  fs.mkdirSync(destino, { recursive: true })
  fs.mkdirSync(join(pasta, 'data'))
  fs.writeFileSync(join(pasta, 'data', 'financas.json'), '{"n":1}')
  fs.copyFileSync(exe('app-atual'), join(casa, `app-${ATUAL}.exe`))
  fs.copyFileSync(exe(`app-${nova}`), join(casa, `app-${NOVA}.exe`))
  assert.equal(spawnSync(exe('setup-atual'), ['/S'], { windowsHide: true }).status, 0)
  fs.rmSync(join(casa, 'instalador.log'))
  const origem = join(destino, 'download.exe')
  fs.copyFileSync(exe('setup-nova'), origem)
  const instalado = join(casa, 'instalado', 'Controls Life.exe')
  const baixada = { id, versao: NOVA, tamanho: fs.statSync(origem).size, sha256: await resumoDoArquivo(origem) }

  async function atualizar({ manterAberto = false, plano = {}, ...opcoes } = {}) {
    const antigo = spawn(instalado, ['--segurar'], { stdio: 'ignore', windowsHide: true })
    abertos.push(antigo)
    await prepararInstalacao({
      pasta, dados: join(pasta, 'data'), executavel: instalado, baixada, versao: ATUAL, argumentos: ['--oculto'],
      pid: antigo.pid, registro, guardado: join(casa, 'cache', 'installer.exe'), ...opcoes,
    })
    const arquivo = join(destino, 'plan.json')
    fs.writeFileSync(arquivo, JSON.stringify({ ...JSON.parse(fs.readFileSync(arquivo, 'utf8')), healthTimeoutSeconds: 3, exitTimeoutSeconds: 10, ...plano }))
    await iniciarAuxiliar(destino)
    if (!manterAberto) antigo.kill()
    const resultado = await ate(() => fs.existsSync(join(destino, 'result.json')) && JSON.parse(fs.readFileSync(join(destino, 'result.json'), 'utf8')))
    assert(resultado, 'O auxiliar não terminou')
    assert(await ate(() => !fs.existsSync(origem)), 'O instalador baixado não foi removido')
    const registroDaFalha = join(destino, 'failure.log')
    return { ...resultado, log: fs.existsSync(registroDaFalha) ? fs.readFileSync(registroDaFalha, 'utf8') : '' }
  }
  const abriu = (nome) => ate(() => fs.existsSync(join(casa, `aberto-${nome}`)) && fs.readFileSync(join(casa, `aberto-${nome}`), 'utf8'), 50)
  const instalouIgual = async (nome) => assert.equal(await resumoDoArquivo(instalado), await resumoDoArquivo(exe(nome)))
  return { casa, pasta, destino, id, origem, baixada, atualizar, abriu, instalouIgual }
}

test('a chave do registro é a do instalador, e a pasta do build não conta como instalada', () => {
  assert.equal(REGISTRO, `Software\\${require('../../package.json').build.nsis.guid}`)
  assert.equal(estaInstalado(join(__dirname, 'Controls Life.exe')), false)
})
test('instala, abre a nova versão e guarda uma cópia dos dados', windows, async (t) => {
  const c = await cenario(t)
  const resultado = await c.atualizar()
  assert.equal(resultado.status, 'success', resultado.log)
  await c.instalouIgual('app-boa')
  assert.equal(await c.abriu(`${NOVA}-atualizacao`), `--oculto --atualizacao-id=${c.id}`)
  assert.equal(fs.readFileSync(join(c.casa, 'instalador.log'), 'utf8'), `${NOVA} /S --updated\n`)
  assert.equal(fs.readFileSync(join(c.destino, 'dados', 'financas.json'), 'utf8'), '{"n":1}')
  assert(!fs.existsSync(join(c.destino, 'previous.exe')))
})
for (const [nova, codigo] of [['quebrada', 'crashed'], ['travada', 'health_timeout']]) {
  test(`versão nova ${nova}: volta para a anterior e abre`, windows, async (t) => {
    const c = await cenario(t, nova)
    const resultado = await c.atualizar()
    assert.deepEqual([resultado.status, resultado.code], ['failed', codigo], resultado.log)
    await c.instalouIgual('app-atual')
    assert.equal(await c.abriu(ATUAL), '--oculto')
    assert.equal(JSON.parse(fs.readFileSync(join(c.pasta, 'atualizacoes', 'ultimo-resultado.json'), 'utf8')).status, 'failed')
  })
}
test('fechar antes de terminar de abrir não desfaz a atualização', windows, async (t) => {
  const c = await cenario(t, 'fechada')
  assert.equal((await c.atualizar()).code, 'closed')
  await c.instalouIgual('app-fechada')
})
test('instalador que falha mantém a versão anterior', windows, async (t) => {
  const c = await cenario(t)
  fs.writeFileSync(join(c.casa, `falha-${NOVA}`), '')
  assert.equal((await c.atualizar()).code, 'install_failed')
  await c.instalouIgual('app-atual')
  assert.equal(await c.abriu(ATUAL), '--oculto')
})
test('não instala nada com o programa aberto', windows, async (t) => {
  const c = await cenario(t)
  assert.equal((await c.atualizar({ manterAberto: true, plano: { exitTimeoutSeconds: 1 } })).code, 'exit_timeout')
  assert(!fs.existsSync(join(c.casa, 'instalador.log')))
})
test('recusa instalador alterado ou de outra versão antes de fechar o programa', windows, async (t) => {
  const c = await cenario(t)
  fs.appendFileSync(c.origem, 'x')
  await assert.rejects(c.atualizar(), /mudou/)
  Object.assign(c.baixada, { versao: '0.3.0', tamanho: fs.statSync(c.origem).size, sha256: await resumoDoArquivo(c.origem) })
  await assert.rejects(c.atualizar(), /preparar/)
  assert(!fs.existsSync(join(c.casa, 'instalador.log')))
})
test('a janela aparece durante a instalação e some no final', windows, async (t) => {
  const c = await cenario(t, 'travada')
  const janelas = async () => (await promisify(execFile)('powershell.exe', ['-NoProfile', '-Command',
    `Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -like '*janela.ps1*${c.id}*' } | ForEach-Object { 'processo'; (Get-Process -Id $_.ProcessId).MainWindowTitle }`], { windowsHide: true })).stdout
  const fim = c.atualizar({ cores: { accent: '#57c795' }, plano: { healthTimeoutSeconds: 15 } })
  assert(await ate(async () => /Atualizando Controls Life/.test(await janelas()), 40), 'A janela não apareceu')
  assert.equal((await fim).code, 'health_timeout')
  assert(await ate(async () => !/processo/.test(await janelas()), 60), 'A janela não fechou')
  assert(!fs.existsSync(join(c.destino, 'window-error.log')))
})
test('a confirmação só vale para a tentativa e a versão esperadas', (t) => {
  const pasta = fs.mkdtempSync(join(tmpdir(), 'controlslife-teste-'))
  t.after(() => apagar(pasta))
  const id = randomUUID()
  const destino = pastaDaTentativa(pasta, id)
  fs.mkdirSync(destino, { recursive: true })
  fs.writeFileSync(join(destino, 'plan.json'), JSON.stringify({ id, version: NOVA }))
  for (const errado of [{ id: '' }, { id: randomUUID() }, { versao: ATUAL }]) assert.equal(confirmarAbertura({ pasta, id, versao: NOVA, ...errado }), false)
  assert(!fs.existsSync(join(destino, 'health.json')))
  assert.equal(confirmarAbertura({ pasta, id, versao: NOVA }), true)
  assert(fs.existsSync(join(destino, 'health.json')))
})
