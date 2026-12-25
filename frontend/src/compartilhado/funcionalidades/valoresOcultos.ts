import { useSyncExternalStore } from 'react'

const CHAVE = 'controls-life-valores-ocultos'
const ouvintes = new Set<() => void>()

/** É uma preferência da interface, como o tema, então não vai para os saves nem para o backup. */
function lerPreferencia(): boolean {
  try {
    return localStorage.getItem(CHAVE) === 'sim'
  } catch {
    return false
  }
}

const PASSOS = 14
const INTERVALO = 45

let ocultos = lerPreferencia()
/** De 0 (visíveis) a PASSOS (ocultos). Anda aos poucos, para animar a troca. */
let passo = ocultos ? PASSOS : 0
let andando: ReturnType<typeof setInterval> | undefined

const avisar = () => ouvintes.forEach((ouvinte) => ouvinte())

function andar() {
  const destino = ocultos ? PASSOS : 0
  if (passo !== destino) passo += Math.sign(destino - passo)
  if (passo === destino) {
    clearInterval(andando)
    andando = undefined
  }
  avisar()
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

/** Sem `animar`, a troca é imediata. */
export function alternarValoresOcultos(animar: boolean) {
  ocultos = !ocultos
  try {
    localStorage.setItem(CHAVE, ocultos ? 'sim' : 'nao')
  } catch {
    // Sem armazenamento, a escolha vale só até fechar.
  }
  if (animar) andando ??= setInterval(andar, INTERVALO)
  else passo = ocultos ? PASSOS : 0
  avisar()
}

/** Indica se os valores em dinheiro devem aparecer mascarados. */
export const useValoresOcultos = () => useSyncExternalStore(assinar, () => ocultos)

/** Quanto os valores já estão escondidos, de 0 a 1. */
export const useNivelOculto = () => useSyncExternalStore(assinar, () => passo) / PASSOS
