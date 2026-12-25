import { useLayoutEffect, useRef } from 'react'
import { movimentoReduzido } from './movimento'

/** Quanto o começo de um texto atrasa, do topo até o fim da janela. */
const ATRASO_MAXIMO = 600
const POR_LETRA = 32
const DURACAO_MINIMA = 180
const DURACAO_MAXIMA = 850

interface Trecho {
  no: Text
  inicio: number
  duracao: number
  falta: Range
  cursor: Range
}

const emAndamento = new Map<HTMLElement, () => void>()

function realce(nome: string): Highlight {
  const existente = CSS.highlights.get(nome)
  if (existente) return existente
  const novo = new Highlight()
  CSS.highlights.set(nome, novo)
  return novo
}

/** Textos visíveis na janela. O que está fora dela aparece pronto. */
function trechosDe(raiz: HTMLElement): Trecho[] {
  const trechos: Trecho[] = []
  const textos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
  while (textos.nextNode()) {
    const no = textos.currentNode as Text
    const pai = no.parentElement
    if (!pai || !no.data.trim() || pai.closest('svg')) continue
    const { top, bottom } = pai.getBoundingClientRect()
    if (bottom < 0 || top > window.innerHeight) continue
    trechos.push({
      no,
      inicio: (Math.max(0, top) / window.innerHeight) * ATRASO_MAXIMO,
      duracao: Math.min(DURACAO_MAXIMA, Math.max(DURACAO_MINIMA, no.length * POR_LETRA)),
      falta: new Range(),
      cursor: new Range(),
    })
  }
  return trechos
}

/**
 * Mostra os textos de um elemento como se fossem digitados. Os textos já estão na página: o que
 * ainda não foi "digitado" só fica transparente (veja `::highlight` em estilos.css). Assim nada
 * muda de lugar e os leitores de tela leem tudo de uma vez. Devolve a função que encerra.
 */
export function digitar(raiz: HTMLElement): () => void {
  if (typeof Highlight === 'undefined' || movimentoReduzido()) return () => {}
  for (const [elemento, encerrar] of emAndamento) if (raiz.contains(elemento)) encerrar()

  const faltando = realce('por-digitar')
  const cursores = realce('cursor-digitacao')
  let trechos = trechosDe(raiz)
  let quadro = 0
  let comeco: number | null = null

  function tirar({ falta, cursor }: Trecho) {
    faltando.delete(falta)
    cursores.delete(cursor)
  }

  function avancar(agora: number) {
    comeco ??= agora
    const passado = agora - comeco
    trechos = trechos.filter((trecho) => {
      const { no, inicio, duracao, falta, cursor } = trecho
      const progresso = Math.max(0, (passado - inicio) / duracao)
      const letras = Math.floor(progresso * no.length)
      if (progresso >= 1 || letras >= no.length) {
        tirar(trecho)
        return false
      }
      falta.setStart(no, letras)
      falta.setEnd(no, no.length)
      faltando.add(falta)
      if (progresso > 0) {
        cursor.setStart(no, letras)
        cursor.setEnd(no, letras + 1)
        cursores.add(cursor)
      }
      return true
    })
    if (trechos.length > 0) quadro = requestAnimationFrame(avancar)
    else emAndamento.delete(raiz)
  }

  function encerrar() {
    cancelAnimationFrame(quadro)
    trechos.forEach(tirar)
    trechos = []
    emAndamento.delete(raiz)
  }

  emAndamento.set(raiz, encerrar)
  avancar(performance.now())
  return encerrar
}

/** Digita os textos do elemento quando ele aparece e sempre que a chave muda. */
export function useDigitacao<T extends HTMLElement>(chave?: string) {
  const elemento = useRef<T>(null)
  useLayoutEffect(() => (elemento.current ? digitar(elemento.current) : undefined), [chave])
  return elemento
}
