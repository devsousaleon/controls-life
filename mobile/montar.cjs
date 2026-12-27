/** Monta o APK com o Gradle e o deixa em dist/ControlsLife.apk. */
const { spawnSync } = require('node:child_process')
const { copyFileSync, mkdirSync } = require('node:fs')
const { join } = require('node:path')

const android = join(__dirname, 'android')
const windows = process.platform === 'win32'
const { status } = spawnSync(windows ? '.\\gradlew.bat' : './gradlew', ['testDebugUnitTest', 'assembleDebug'], {
  cwd: android,
  stdio: 'inherit',
  shell: windows,
})
if (status !== 0) process.exit(status ?? 1)

const destino = join(__dirname, '..', 'dist')
mkdirSync(destino, { recursive: true })
copyFileSync(join(android, 'app/build/outputs/apk/debug/app-debug.apk'), join(destino, 'ControlsLife.apk'))
console.log(`APK: ${join(destino, 'ControlsLife.apk')}`)
