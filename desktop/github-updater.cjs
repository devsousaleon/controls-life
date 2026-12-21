const { readFile, writeFile, mkdir, rename, unlink, stat } = require('node:fs/promises')
const { open } = require('node:fs/promises')
const { join } = require('node:path')
const { randomUUID, createHash } = require('node:crypto')
const contract = require('./update-contract.cjs')
const { jobDirectory, idPattern, hashFile, markHealthy } = require('./portable-update.cjs')
class UpdaterError extends Error {}
const failure = message => new UpdaterError(message)
const apiOrigin = 'https://api.github.com'
const downloadHosts = new Set(['api.github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com', 'github.com'])
const parseJson = raw => JSON.parse(raw.replace(/^\uFEFF/, ''))
function credential(value) {
  if (typeof value !== 'string') throw failure('Informe um token válido ou deixe o campo vazio para um repositório público.')
  const token = value.trim().replace(/^Bearer\s+/i, '')
  if (token && !/^[A-Za-z0-9_]{20,512}$/.test(token)) throw failure('O token do GitHub parece incompleto ou contém caracteres inválidos.')
  return token || null
}
async function renameWithRetry(from, to) {
  // No Windows, antivírus e indexador podem segurar o arquivo por instantes (EPERM/EBUSY/EACCES).
  for (let attempt = 0; ; attempt++) {
    try { return await rename(from, to) }
    catch (error) { if (attempt >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(error?.code)) throw error; await new Promise(resolve => setTimeout(resolve, 100 * (attempt + 1))) }
  }
}

async function createGithubUpdater({ profile, safeStorage, currentVersion, portableTarget = null, updateId = '', request = globalThis.fetch, onChange = () => {}, install = async () => { throw failure('Instalação indisponível.') } }) {
  currentVersion = contract.version(currentVersion)
  const directory = join(profile, 'data'), settingsFile = join(directory, 'github-settings.json'), credentialFile = join(directory, 'github-credential.bin')
  const updatesRoot = join(profile, 'updates')
  // Sem configuração salva, usa o repositório do próprio projeto com a verificação na abertura ligada.
  let settings = { schemaVersion: 1, repository: contract.DEFAULT_REPOSITORY, enabled: true, lastCheckedAt: null, blockedVersion: null, lastResultId: null }
  let revision = 0
  let token = null, issue = '', controller = null, busy = false, candidate = null, release = null, writes = Promise.resolve()
  const supported = process.platform === 'win32' && process.arch === 'x64' && Boolean(portableTarget)
  let state = { phase: 'idle', message: 'Configure o GitHub para receber atualizações.', latestVersion: null, downloaded: 0, total: 0 }
  async function atomic(file, value) {
    await mkdir(directory, { recursive: true })
    const temporary = file + '.' + randomUUID() + '.tmp'
    try { await writeFile(temporary, value); await renameWithRetry(temporary, file) } finally { await unlink(temporary).catch(() => {}) }
  }
  function persist(next = settings) { const value = JSON.stringify(next, null, 2); const operation = writes.then(() => atomic(settingsFile, value)); writes = operation.catch(() => {}); return operation }
  function snapshot() { return { ...state, revision, configured: Boolean(settings.repository), repository: settings.repository, enabled: settings.enabled, authenticated: Boolean(token), currentVersion, supported, lastCheckedAt: settings.lastCheckedAt, issue, busy: busy || state.phase === 'installing', canUpdate: Boolean(supported && release), automaticBlocked: Boolean(settings.blockedVersion && settings.blockedVersion === state.latestVersion) } }
  function emit(value = {}) { revision++; state = { ...state, ...value }; try { onChange(snapshot()) } catch {} }
  try {
    const saved = parseJson(await readFile(settingsFile, 'utf8'))
    if (saved.schemaVersion === 1) settings = { schemaVersion: 1, repository: saved.repository ? contract.repository(saved.repository) : '', enabled: saved.enabled === true, lastCheckedAt: typeof saved.lastCheckedAt === 'string' ? saved.lastCheckedAt : null, blockedVersion: typeof saved.blockedVersion === 'string' ? contract.version(saved.blockedVersion) : null, lastResultId: idPattern.test(saved.lastResultId || '') ? saved.lastResultId : null }
  } catch (error) { if (error.code !== 'ENOENT') issue = 'Não foi possível ler a configuração do GitHub. Configure a conexão novamente.' }
  try {
    const encrypted = await readFile(credentialFile)
    if (!safeStorage.isEncryptionAvailable()) issue = 'O Windows não disponibilizou a proteção do token do GitHub.'
    else {
      const saved = JSON.parse(safeStorage.decryptString(encrypted))
      if (saved.repository?.toLowerCase() !== settings.repository.toLowerCase()) throw new Error('Credential scope mismatch')
      token = credential(saved.token)
    }
  } catch (error) { if (error.code !== 'ENOENT') issue = 'Não foi possível ler o token protegido. Configure a conexão com o GitHub novamente.' }
  if (settings.repository) state = { ...state, phase: 'configured', message: 'Conexão com o GitHub configurada.' }
  if (issue) state = { ...state, phase: 'error', message: issue }
  async function consumeResult() {
    try {
      const result = parseJson(await readFile(join(updatesRoot, 'last-result.json'), 'utf8'))
      if (!idPattern.test(result.id || '') || result.id === settings.lastResultId || !['success', 'failed'].includes(result.status)) return
      const latest = contract.version(result.version)
      settings.lastResultId = result.id
      if (result.status === 'failed') {
        settings.blockedVersion = latest
        emit({ phase: 'error', latestVersion: latest, message: result.code === 'rollback_failed' ? 'A atualização falhou. A cópia da versão anterior está no arquivo .previous.exe, ao lado do aplicativo.' : 'A última atualização não foi concluída. A versão anterior foi preservada; você pode tentar novamente pelos parâmetros.' })
      } else { settings.blockedVersion = null; emit({ phase: 'updated', message: 'Atualização instalada. Versão ' + currentVersion + '.' }) }
      await persist()
    } catch {}
  }
  await consumeResult()
  function auth(secret, accept = 'application/vnd.github+json') { return { Accept: accept, 'User-Agent': 'ControlsLife/' + currentVersion, 'X-GitHub-Api-Version': '2026-03-10', ...(secret ? { Authorization: 'Bearer ' + secret } : {}) } }
  async function fetchResponse(url, secret, signal, binary = false) {
    let address = new URL(url)
    for (let redirects = 0; redirects < 5; redirects++) {
      if (address.protocol !== 'https:' || address.port || address.username || address.password || !(binary ? downloadHosts.has(address.hostname) : address.origin === apiOrigin)) throw failure('O GitHub retornou um endereço de download não permitido.')
      let response
      try { response = await request(address.href, { headers: address.origin === apiOrigin ? auth(secret, binary ? 'application/octet-stream' : undefined) : { Accept: 'application/octet-stream', 'User-Agent': 'ControlsLife/' + currentVersion }, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'manual', cache: 'no-store', signal }) }
      catch { if (signal.aborted) throw signal.reason; throw failure('Não foi possível acessar o GitHub. O aplicativo continua disponível.') }
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location'); if (!binary || !location) throw failure('O endereço do repositório mudou. Atualize a configuração do GitHub.')
        address = new URL(location, address); await response.body?.cancel().catch(() => {}); continue
      }
      if (response.status === 401) throw failure('O GitHub não aceitou o token. Confira a credencial nos parâmetros.')
      if (response.status === 403 || response.status === 429) throw failure(response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0' ? 'O GitHub pediu uma pausa nas consultas. Tente novamente mais tarde.' : 'O token não tem acesso ao repositório. Confira a permissão de leitura de conteúdo.')
      return response
    }
    throw failure('O GitHub retornou redirecionamentos demais para o download.')
  }
  async function limited(response, maximum) {
    if (!response.body) throw failure('O GitHub retornou um arquivo vazio.')
    const chunks = []; let size = 0
    for await (const chunk of response.body) { size += chunk.length; if (size > maximum) throw failure('A resposta do GitHub excedeu o tamanho permitido.'); chunks.push(Buffer.from(chunk)) }
    return Buffer.concat(chunks)
  }
  async function api(path, secret, signal) {
    const response = await fetchResponse(apiOrigin + '/repos/' + path, secret, signal)
    if (response.status === 404) return null
    if (!response.ok) throw failure('O GitHub está indisponível no momento. Tente novamente mais tarde.')
    try { return JSON.parse((await limited(response, 1024 * 1024)).toString('utf8')) } catch (error) { if (error instanceof UpdaterError) throw error; throw failure('O GitHub retornou uma resposta inválida.') }
  }
  async function asset(id, secret, signal) {
    const response = await fetchResponse(apiOrigin + '/repos/' + settings.repository + '/releases/assets/' + id, secret, signal, true)
    if (!response.ok) throw failure('O arquivo da atualização não está disponível nessa publicação do GitHub.')
    return response
  }
  async function lookup(signal, automatic) {
    if (candidate) await unlink(candidate.file).catch(() => {})
    release = null; candidate = null
    emit({ phase: 'checking', message: 'Verificando novas versões no GitHub…', latestVersion: null, downloaded: 0, total: 0 })
    if (!settings.repository) throw failure('Configure o repositório do GitHub nos parâmetros.')
    const limit = AbortSignal.any([signal, AbortSignal.timeout(10000)])
    const data = await api(settings.repository + '/releases/latest', token, limit)
    settings.lastCheckedAt = new Date().toISOString(); await persist()
    if (!data) {
      if (!await api(settings.repository, token, limit)) throw failure('Repositório não encontrado ou sem acesso. Confira o endereço e o token.')
      emit({ phase: 'no-release', message: 'Conexão confirmada. Ainda não existe uma versão estável publicada em Releases.' }); return
    }
    let latest
    try { latest = contract.version(data.tag_name) } catch (error) { throw failure(error.message) }
    if (data.draft || data.prerelease || !contract.newer(latest, currentVersion)) { emit({ phase: 'current', latestVersion: latest, message: 'Seu Controls Life está atualizado. Versão ' + currentVersion + '.' }); return }
    emit({ latestVersion: latest })
    if (automatic && settings.blockedVersion === latest) { emit({ phase: 'blocked', message: 'A última tentativa dessa versão falhou. Use os parâmetros para tentar novamente; a versão atual foi mantida.' }); return }
    const assets = Array.isArray(data.assets) ? data.assets : []
    const manifests = assets.filter(value => value.name === contract.MANIFEST_NAME && value.state === 'uploaded')
    const executables = assets.filter(value => value.name === contract.EXE_NAME && value.state === 'uploaded')
    if (manifests.length !== 1 || executables.length !== 1 || !Number.isSafeInteger(manifests[0].id) || manifests[0].id <= 0 || manifests[0].size < 1 || manifests[0].size > 65536) throw failure('Publique ' + contract.EXE_NAME + ' e ' + contract.MANIFEST_NAME + ' na mesma Release para habilitar a atualização.')
    const buffer = await limited(await asset(manifests[0].id, token, limit), 65536)
    if (buffer.length !== manifests[0].size) throw failure('O arquivo de informações da versão está incompleto.')
    if (manifests[0].digest && manifests[0].digest.toLowerCase() !== 'sha256:' + createHash('sha256').update(buffer).digest('hex')) throw failure('As informações da atualização não passaram na verificação de integridade.')
    try { release = { ...contract.manifest(JSON.parse(buffer.toString('utf8')), latest, executables[0]), repository: settings.repository } }
    catch (error) { throw failure(error instanceof SyntaxError ? 'O arquivo ' + contract.MANIFEST_NAME + ' é inválido.' : error.message) }
    emit({ phase: 'available', message: 'A versão ' + latest + ' está disponível para atualizar.', latestVersion: latest })
  }
  async function perform(action) {
    if (busy || state.phase === 'installing') throw failure('Uma operação de atualização já está em andamento.')
    busy = true; controller = new AbortController(); emit()
    try { await action(controller.signal) }
    catch (error) {
      if (controller.signal.aborted) emit({ phase: 'cancelled', message: 'Atualização cancelada. O aplicativo continuará com a versão atual.', downloaded: 0, total: 0 })
      else { const message = error instanceof UpdaterError ? error.message : error?.name === 'TimeoutError' ? 'A consulta ao GitHub demorou demais. Tente novamente; o aplicativo continua disponível.' : 'Não foi possível concluir a atualização. Confira o espaço disponível e as permissões da pasta do aplicativo.'
      emit({ phase: 'error', message }); throw failure(message) }
    } finally { controller = null; busy = false; emit() }
    return snapshot()
  }
  async function download(signal) {
    if (!supported) throw failure('Para instalar atualizações, abra o executável portátil. No desenvolvimento, o código permanece sob controle do Git.')
    if (!release) await lookup(signal, false)
    if (!release) return
    const selected = release
    if (candidate && candidate.version === selected.version && candidate.repository === selected.repository && candidate.sha256 === selected.sha256) {
      const info = await stat(candidate.file).catch(() => null)
      if (info?.size === candidate.size && await hashFile(candidate.file) === candidate.sha256) { emit({ phase: 'ready', message: 'Download verificado. A atualização está pronta para instalar.', downloaded: candidate.size, total: candidate.size }); return }
      await unlink(candidate.file).catch(() => {}); candidate = null
    }
    const id = randomUUID(), job = jobDirectory(profile, id), partial = join(job, 'download.part'), file = join(job, 'download.exe')
    await mkdir(job, { recursive: true })
    const limit = AbortSignal.any([signal, AbortSignal.timeout(5 * 60 * 1000)])
    let handle, complete = false
    emit({ phase: 'downloading', message: 'Baixando a versão ' + selected.version + '…', downloaded: 0, total: selected.size })
    try {
      const response = await asset(selected.assetId, token, limit)
      const length = response.headers.get('content-length')
      if (length !== null && !response.headers.get('content-encoding') && Number(length) !== selected.size) throw failure('O tamanho informado pelo download não corresponde ao pacote publicado.')
      if (!response.body) throw failure('O arquivo da atualização veio vazio.')
      handle = await open(partial, 'wx')
      const hash = createHash('sha256'); let size = 0, last = 0, prefix = Buffer.alloc(0)
      for await (const data of response.body) {
        if (signal.aborted) throw signal.reason
        const chunk = Buffer.from(data); size += chunk.length
        if (size > selected.size) throw failure('O download ultrapassou o tamanho informado. O pacote foi descartado.')
        if (prefix.length < 2) prefix = Buffer.concat([prefix, chunk]).subarray(0, 2)
        hash.update(chunk); await handle.writeFile(chunk)
        if (Date.now() - last > 150) { last = Date.now(); emit({ downloaded: size }) }
      }
      await handle.close(); handle = null
      if (size !== selected.size || hash.digest('hex') !== selected.sha256 || prefix.toString('ascii') !== 'MZ') throw failure('O download não passou na verificação de integridade. A versão atual foi preservada.')
      await rename(partial, file); complete = true
      candidate = { ...selected, id, file }
      emit({ phase: 'ready', message: 'Download verificado. A atualização está pronta para instalar.', downloaded: size })
    } catch (error) {
      if (error instanceof UpdaterError || signal.aborted || error?.code) throw error
      throw failure(limit.aborted ? 'O download demorou demais. Tente novamente quando a conexão estiver disponível.' : 'O download foi interrompido. A versão atual foi mantida; tente novamente.')
    } finally { if (handle) await handle.close().catch(() => {}); if (!complete) await unlink(partial).catch(() => {}) }
  }
  return {
    status: async () => { await consumeResult(); return snapshot() },
    connect: value => perform(async signal => {
      let name; try { name = contract.repository(value?.repository) } catch (error) { throw failure(error.message) }
      let secret = credential(value?.token ?? '')
      if (!secret && name.toLowerCase() === settings.repository.toLowerCase()) secret = token
      if (secret && !safeStorage.isEncryptionAvailable()) throw failure('O Windows não disponibilizou a proteção do token. Ele não foi salvo.')
      emit({ phase: 'connecting', message: 'Testando acesso ao repositório…' })
      const limit = AbortSignal.any([signal, AbortSignal.timeout(10000)])
      if (!await api(name, secret, limit)) throw failure('Repositório não encontrado ou sem acesso. Confira o endereço e o token.')
      if (!Array.isArray(await api(name + '/releases?per_page=1', secret, limit))) throw failure('Não foi possível ler as publicações. Confira a permissão Contents: read do token.')
      if (secret) await atomic(credentialFile, safeStorage.encryptString(JSON.stringify({ repository: name, token: secret })))
      else await unlink(credentialFile).catch(error => { if (error.code !== 'ENOENT') throw error })
      const next = { ...settings, repository: name, enabled: value.enabled !== false, blockedVersion: null, lastCheckedAt: null }
      await persist(next); settings = next; token = secret; issue = ''; release = null; candidate = null
      emit({ phase: 'configured', message: 'GitHub configurado. A abertura verificará novas versões publicadas.', latestVersion: null })
    }),
    enable: value => perform(async () => { if (typeof value !== 'boolean' || !settings.repository) throw failure('Configure o repositório antes de ativar as atualizações.'); settings.enabled = value; await persist(); emit({ message: value ? 'Atualização automática na abertura ativada.' : 'Atualização automática na abertura desativada.' }) }),
    disconnect: () => perform(async () => { await unlink(credentialFile).catch(error => { if (error.code !== 'ENOENT') throw error }); settings = { schemaVersion: 1, repository: '', enabled: false, lastCheckedAt: null, blockedVersion: null, lastResultId: settings.lastResultId }; await persist(); token = null; issue = ''; release = null; candidate = null; emit({ phase: 'idle', message: 'Conexão com o GitHub removida.', latestVersion: null, downloaded: 0, total: 0 }) }),
    check: ({ automatic = false } = {}) => perform(signal => lookup(signal, automatic)),
    download: () => perform(download),
    apply: () => perform(async () => { if (!supported || !candidate) throw failure('Baixe e verifique a atualização antes de instalar.'); emit({ phase: 'installing', message: 'Preparando a instalação. O aplicativo será reiniciado.' }); await install(candidate) }),
    cancel: () => { if (state.phase !== 'installing') controller?.abort(); return snapshot() },
    markHealthy: async () => { const healthy = await markHealthy({ profile, target: portableTarget, currentVersion, id: updateId }); if (healthy) emit({ phase: 'updated', message: 'Atualizado para a versão ' + currentVersion + '.' }); return healthy },
    resumedUpdate: idPattern.test(updateId || ''),
    flush: () => writes,
  }
}
module.exports = { createGithubUpdater }
