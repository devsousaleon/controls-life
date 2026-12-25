import { useSyncExternalStore } from 'react'
import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { baixarArquivo } from '../../../compartilhado/infraestrutura/baixarArquivo'
import {
  lerCopia,
  listarChavesDeCopias,
  observarCopias,
  removerCopias,
} from '../../../compartilhado/infraestrutura/copiasCorrompidas'

/** Chaves das cópias de dados que não puderam ser lidos. */
export function useCopias(): string[] {
  // Texto único, para o React comparar por valor.
  const chaves = useSyncExternalStore(observarCopias, () => listarChavesDeCopias().join('\n'))
  return chaves ? chaves.split('\n') : []
}

export const baixarCopia = (chave: string) =>
  baixarArquivo(`${chave.replaceAll(':', '-')}.json`, lerCopia(chave), 'application/json')

export const descartarCopia = (chave: string) =>
  mostrarRetorno('Cópia descartada.', removerCopias([chave]))
