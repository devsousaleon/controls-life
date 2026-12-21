// Regras da publicação no GitHub: o que o atualizador aceita e o que o build gera.
const APP_ID = 'local.controlslife.desktop'
const PRODUCT_NAME = 'Controls Life'
const MANIFEST_NAME = 'controls-life-update.json'
const EXE_NAME = 'ControlsLife.exe'
const MAX_SIZE = 600 * 1024 * 1024
const DEFAULT_REPOSITORY = 'devsousaleon/controls-life'

function version(value) {
  if (typeof value !== 'string' || !/^v?(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/.test(value)) throw new Error('A publicação precisa usar uma versão estável no formato v1.2.3.')
  return value.replace(/^v/, '')
}

function newer(left, right) {
  const a = version(left).split('.').map(Number), b = version(right).split('.').map(Number)
  for (let index = 0; index < 3; index++) { if (a[index] !== b[index]) return a[index] > b[index] }
  return false
}

function repository(value) {
  if (typeof value !== 'string' || value.length > 300) throw new Error('Informe o endereço do repositório no GitHub.')
  let name = value.trim()
  if (/^https:\/\//i.test(name)) {
    const url = new URL(name)
    if (!['github.com', 'www.github.com'].includes(url.hostname) || url.port || url.username || url.password || url.search || url.hash) throw new Error('Use um endereço https://github.com/usuario/projeto.')
    name = url.pathname.replace(/^\//, '').replace(/\/$/, '')
  }
  name = name.replace(/\.git$/, '')
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9_.-]{1,100}$/.test(name) || ['.', '..'].includes(name.split('/')[1])) throw new Error('Use usuario/projeto ou o endereço completo do repositório no GitHub.')
  return name
}

function manifest(value, releaseVersion, asset) {
  if (!value || value.schemaVersion !== 1 || value.appId !== APP_ID || value.target !== 'portable' || value.platform !== 'win32' || value.arch !== 'x64' || value.file !== EXE_NAME || version(value.version) !== version(releaseVersion)) throw new Error('O pacote publicado não é compatível com o Controls Life portátil para Windows x64.')
  if (!Number.isSafeInteger(value.size) || value.size < 1024 || value.size > MAX_SIZE || asset?.size !== value.size || asset?.name !== EXE_NAME || asset?.state !== 'uploaded' || !Number.isSafeInteger(asset?.id) || asset.id <= 0 || !/^[a-f0-9]{64}$/i.test(value.sha256)) throw new Error('O tamanho ou a verificação do pacote publicado é inválido.')
  if (asset.digest && asset.digest.toLowerCase() !== 'sha256:' + value.sha256.toLowerCase()) throw new Error('O arquivo publicado no GitHub não corresponde à verificação da versão.')
  return { ...value, version: version(value.version), sha256: value.sha256.toLowerCase(), assetId: asset.id }
}

module.exports = { APP_ID, PRODUCT_NAME, MANIFEST_NAME, EXE_NAME, MAX_SIZE, DEFAULT_REPOSITORY, version, newer, repository, manifest }
