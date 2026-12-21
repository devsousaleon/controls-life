const { readFile, writeFile, unlink, stat } = require('node:fs/promises')
const { createReadStream } = require('node:fs')
const { createHash } = require('node:crypto')
const { join, resolve, dirname, basename } = require('node:path')
const { spawn } = require('node:child_process')
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
function jobDirectory(profile, id) {
  if (!idPattern.test(id)) throw new Error('Identificador de atualização inválido.')
  const root = resolve(profile, 'updates'), directory = resolve(root, id)
  if (dirname(directory) !== root) throw new Error('Pasta de atualização inválida.')
  return directory
}
async function hashFile(file) { const hash = createHash('sha256'); for await (const chunk of createReadStream(file)) hash.update(chunk); return hash.digest('hex') }
function samePath(a, b) { return process.platform === 'win32' ? resolve(a).toLowerCase() === resolve(b).toLowerCase() : resolve(a) === resolve(b) }
async function prepareInstall({ profile, target, candidate, appPid = process.pid, parentPid = process.ppid, demo = false, currentVersion = null }) {
  if (process.platform !== 'win32' || typeof target !== 'string' || !/\.exe$/i.test(target)) throw new Error('A instalação automática está disponível no executável portátil para Windows.')
  target = resolve(target)
  const directory = jobDirectory(profile, candidate.id), source = join(directory, 'download.exe')
  if (!samePath(source, candidate.file) || samePath(source, target) || !(await stat(target)).isFile()) throw new Error('O local da atualização é inválido.')
  const metadata = await stat(source)
  if (metadata.size !== candidate.size || await hashFile(source) !== candidate.sha256) throw new Error('O pacote foi alterado depois do download. Verifique a atualização novamente.')
  const plan = {
    schemaVersion: 1, id: candidate.id, version: candidate.version, currentVersion, target, source,
    sha256: candidate.sha256, originalSha256: await hashFile(target), appPid, parentPid,
    healthTimeoutSeconds: 120, exitTimeoutSeconds: 120,
    arguments: ['--user-data-dir=' + resolve(profile), '--controls-life-update-id=' + candidate.id, ...(demo ? ['--demo'] : [])],
  }
  for (const name of ['installer-ready.json', 'health.json', 'result.json', 'launcher.json']) await unlink(join(directory, name)).catch(error => { if (error.code !== 'ENOENT') throw error })
  await writeFile(join(directory, 'apply.ps1'), await readFile(join(__dirname, 'update-helper.ps1')))
  await writeFile(join(directory, 'plan.json'), JSON.stringify(plan, null, 2), 'utf8')
  return { directory, plan }
}
async function launchInstaller({ directory }) {
  const powershell = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  const quote = value => "'" + value.replaceAll("'", "''") + "'"
  const childCommand = '$ErrorActionPreference = \'Stop\'; & ' + quote(join(directory, 'apply.ps1')) + ' -PlanPath ' + quote(join(directory, 'plan.json'))
  const encoded = Buffer.from(childCommand, 'utf16le').toString('base64')
  // Start-Process gives the helper an independent, hidden Windows process. Do not use
  // Node's DETACHED_PROCESS flag: Windows PowerShell can exit without running its script.
  const bootstrap = '$ErrorActionPreference = \'Stop\'; $worker = Start-Process -FilePath ' + quote(powershell) + ' -ArgumentList @(\'-NoProfile\',\'-NonInteractive\',\'-ExecutionPolicy\',\'Bypass\',\'-WindowStyle\',\'Hidden\',\'-EncodedCommand\',\'' + encoded + '\') -WindowStyle Hidden -RedirectStandardError ' + quote(join(directory, 'worker-error.log')) + ' -PassThru; [IO.File]::WriteAllText(' + quote(join(directory, 'launcher.json')) + ', (@{ id = ' + quote(basename(directory)) + '; pid = $worker.Id } | ConvertTo-Json -Compress), (New-Object Text.UTF8Encoding($false)))'
  const child = spawn(powershell, ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(bootstrap, 'utf16le').toString('base64')], { stdio: 'ignore', windowsHide: true })
  let failed = false
  child.once('error', () => { failed = true }); child.once('exit', code => { if (code !== 0) failed = true })
  async function stopWorker() {
    try { const value = JSON.parse(await readFile(join(directory, 'launcher.json'), 'utf8')); if (value.id === basename(directory) && Number.isSafeInteger(value.pid) && value.pid > 0 && ![process.pid, process.ppid].includes(value.pid)) process.kill(value.pid) } catch {}
    child.kill()
  }
  try {
    for (let attempt = 0; attempt < 300; attempt++) {
      if (failed) throw new Error('O Windows não iniciou o processo de atualização. O aplicativo atual foi mantido.')
      const ready = await readFile(join(directory, 'installer-ready.json'), 'utf8').then(JSON.parse).catch(() => null)
      if (ready?.id === basename(directory)) { child.unref(); return }
      const result = await readFile(join(directory, 'result.json'), 'utf8').then(JSON.parse).catch(() => null)
      if (result?.status === 'failed') throw new Error('O Windows não conseguiu preparar a atualização. O aplicativo atual foi mantido.')
      const launched = await readFile(join(directory, 'launcher.json'), 'utf8').then(JSON.parse).catch(() => null)
      if (launched?.id === basename(directory) && Number.isSafeInteger(launched.pid)) { try { process.kill(launched.pid, 0) } catch (error) { if (error.code === 'ESRCH') throw new Error('O processo auxiliar não conseguiu iniciar. O aplicativo atual foi mantido.') } }
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    throw new Error('Não foi possível preparar a instalação. O aplicativo atual foi mantido.')
  } catch (error) { await stopWorker(); throw error }
}
async function markHealthy({ profile, target, currentVersion, id }) {
  if (!idPattern.test(id || '') || !target) return false
  const directory = jobDirectory(profile, id)
  let plan
  try { plan = JSON.parse(await readFile(join(directory, 'plan.json'), 'utf8')) } catch { return false }
  if (plan.schemaVersion !== 1 || plan.id !== id || plan.version !== currentVersion || !samePath(plan.target, target)) return false
  const value = JSON.stringify({ id, version: currentVersion, status: 'ready' })
  await writeFile(join(directory, 'health.tmp'), value, 'utf8')
  await require('node:fs/promises').rename(join(directory, 'health.tmp'), join(directory, 'health.json'))
  return true
}
module.exports = { jobDirectory, idPattern, hashFile, samePath, prepareInstall, launchInstaller, markHealthy }
