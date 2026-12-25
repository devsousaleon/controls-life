import { ErroAoSalvar } from '../funcionalidades/criarStore'
import { armazenamento } from './armazenamento'

/**
 * Dados que não puderam ser lidos ficam guardados à parte, em "<chave>:corrompido", até a pessoa
 * baixar ou descartar. Uma cópia nunca substitui outra diferente.
 */
export interface CopiaCorrompida {
  chave: string
  texto: string
}

const FORMATO = /^controls-life:[^:]+:corrompido(:\d+)?$/
const ouvintes = new Set<() => void>()
const emitir = () => ouvintes.forEach((ouvinte) => ouvinte())

export const listarChavesDeCopias = (): string[] =>
  armazenamento
    .chaves()
    .filter((chave) => FORMATO.test(chave))
    .sort()

/** Guarda o conteúdo como cópia e só então o tira da chave original. */
export function moverParaCopia(chave: string, texto: string) {
  const copias = listarChavesDeCopias().filter((c) => c.startsWith(`${chave}:`))
  let destino = `${chave}:corrompido`
  for (let n = 2; copias.includes(destino); n++) destino = `${chave}:corrompido:${n}`
  try {
    if (!copias.some((c) => armazenamento.ler(c) === texto)) armazenamento.gravar(destino, texto)
    armazenamento.remover(chave)
  } catch {
    // Sem poder gravar, o original fica onde está e uma nova tentativa acontece na próxima abertura.
  }
  emitir()
}

export const lerCopia = (chave: string): string => armazenamento.ler(chave) ?? ''

/** Apaga as cópias e devolve a função que as traz de volta. */
export function removerCopias(chaves = listarChavesDeCopias()): () => void {
  const removidas: CopiaCorrompida[] = chaves.map((chave) => ({ chave, texto: lerCopia(chave) }))
  chaves.forEach((chave) => armazenamento.remover(chave))
  emitir()
  return () => {
    try {
      removidas.forEach(({ chave, texto }) => armazenamento.gravar(chave, texto))
    } catch (erro) {
      throw new ErroAoSalvar(erro)
    } finally {
      emitir()
    }
  }
}

export function observarCopias(aoMudar: () => void): () => void {
  ouvintes.add(aoMudar)
  window.addEventListener('storage', aoMudar)
  return () => {
    ouvintes.delete(aoMudar)
    window.removeEventListener('storage', aoMudar)
  }
}
