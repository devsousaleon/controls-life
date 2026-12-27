import { savesAndroid } from './android'

/** Onde os textos dos saves ficam. No Windows e no Android, um arquivo por chave; no navegador, o localStorage. */
export interface Armazenamento {
  chaves(): string[]
  /** null só quando a chave não existe. */
  ler(chave: string): string | null
  gravar(chave: string, texto: string): void
  remover(chave: string): void
}

/** Só existe no navegador, usado no desenvolvimento da interface. */
const navegador: Armazenamento = {
  chaves: () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? ''),
  ler: (chave) => localStorage.getItem(chave),
  gravar: (chave, texto) => localStorage.setItem(chave, texto),
  remover: (chave) => localStorage.removeItem(chave),
}

const atual = () => globalThis.controlsLife?.armazenamento ?? savesAndroid() ?? navegador

export const armazenamento: Armazenamento = {
  chaves: () => atual().chaves(),
  ler: (chave) => atual().ler(chave),
  gravar: (chave, texto) => atual().gravar(chave, texto),
  remover: (chave) => atual().remover(chave),
}
