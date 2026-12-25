import { chaveDoDia } from '../../../compartilhado/funcionalidades/tempo'
import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { baixarArquivo } from '../../../compartilhado/infraestrutura/baixarArquivo'
import { modulos } from '../../navegacao/modulos'
import { validarBackup, type BackupLido, type ResultadoBackup } from '../validacao/validarBackup'
import { aplicarBackup, gerarBackup } from './backup'

const TAMANHO_MAXIMO = 20 * 1024 * 1024

export function salvarBackup() {
  const agora = new Date()
  baixarArquivo(
    `controls-life-${chaveDoDia(agora)}.json`,
    gerarBackup(modulos, agora),
    'application/json',
  )
  mostrarRetorno('Backup gerado. Confira a pasta de downloads.', undefined, true)
}

export async function lerBackup(arquivo: File): Promise<ResultadoBackup> {
  if (arquivo.size > TAMANHO_MAXIMO) return { ok: false, erro: 'Este arquivo é grande demais.' }
  try {
    return validarBackup(await arquivo.text(), modulos)
  } catch {
    return { ok: false, erro: 'Não foi possível ler o arquivo. Tente escolher de novo.' }
  }
}

/** Devolve a mensagem de erro, ou null se deu certo. */
export function restaurarBackup(backup: BackupLido): string | null {
  try {
    mostrarRetorno('Backup restaurado.', aplicarBackup(backup, modulos))
    return null
  } catch {
    return 'Não foi possível gravar estes dados. Nada foi alterado.'
  }
}

