import { useSyncExternalStore } from 'react'
import { armazenamento } from '../../../compartilhado/infraestrutura/armazenamento'
import { lerNotas, maisNova, NOTAS, novidadesDesde, VERSAO, type GrupoDeNotas } from './notas'

/** É deste computador, então não vai para os saves nem para o backup. */
const CHAVE = 'controls-life-versao-vista'

export interface JanelaDeNotas {
  titulo: string
  versoes: { versao: string; data?: string; grupos: GrupoDeNotas[] }[]
}

let aberta: JanelaDeNotas | null = null
const ouvintes = new Set<() => void>()

function definir(janela: JanelaDeNotas | null) {
  aberta = janela
  ouvintes.forEach((ouvinte) => ouvinte())
}

function lerVista(): string | null {
  try {
    return localStorage.getItem(CHAVE)
  } catch {
    return VERSAO
  }
}

function marcarVista() {
  const vista = lerVista()
  // Depois de voltar para uma versão anterior, a mais nova continua como vista.
  if (vista && !maisNova(VERSAO, vista)) return
  try {
    localStorage.setItem(CHAVE, VERSAO)
  } catch {
    // Sem armazenamento, a janela apareceria sempre; `lerVista` já evita isso.
  }
}

/** Ao abrir o programa: mostra as novidades uma vez por versão. Só conta como vista ao fechar a janela. */
export function mostrarNovidades() {
  const versoes = novidadesDesde(lerVista(), armazenamento.chaves().some((chave) => chave.startsWith('controls-life:')))
  if (versoes.length) definir({ titulo: 'O que há de novo', versoes })
  else marcarVista()
}

export const abrirHistorico = () => definir({ titulo: 'Notas de atualização', versoes: NOTAS })

/** Notas de uma versão ainda não instalada, escritas na Release do GitHub. */
export const abrirNotasDaNova = (versao: string, texto: string) =>
  definir({ titulo: 'O que muda', versoes: [{ versao, grupos: lerNotas(texto) }] })

export function fecharNotas() {
  marcarVista()
  definir(null)
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

export const useJanelaDeNotas = () => useSyncExternalStore(assinar, () => aberta)
