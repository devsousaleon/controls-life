import { useRef, type PointerEvent, type ReactNode } from 'react'
import { movimentoReduzido } from '../../compartilhado/design/movimento'

const AUMENTO = 0.55
/** Distância do mouse, em pixels, até onde os ícones crescem. */
const ALCANCE = 95

/** Os ícones crescem perto do mouse e empurram os vizinhos, como em um dock. */
export function Dock({ children }: { children: ReactNode }) {
  const dock = useRef<HTMLDivElement>(null)
  const itens = () => [...(dock.current?.children ?? [])] as HTMLElement[]

  function ampliar(evento: PointerEvent) {
    if (!dock.current || evento.pointerType === 'touch' || movimentoReduzido()) return
    const x = evento.clientX - dock.current.getBoundingClientRect().left
    // offsetLeft e offsetWidth não mudam com o transform, então a conta não se realimenta.
    const medidas = itens().map((item) => {
      const centro = item.offsetLeft + item.offsetWidth / 2
      const perto = Math.max(0, 1 - Math.abs(x - centro) / ALCANCE)
      const escala = 1 + AUMENTO * Math.sin((perto * Math.PI) / 2) ** 2
      return { item, escala, sobra: (escala - 1) * item.offsetWidth }
    })
    // Metade do crescimento vai para cada lado, para o conjunto continuar no lugar.
    let deslocamento = -medidas.reduce((soma, { sobra }) => soma + sobra, 0) / 2
    for (const { item, escala, sobra } of medidas) {
      item.style.transform = `translateX(${deslocamento + sobra / 2}px) scale(${escala})`
      deslocamento += sobra
    }
  }

  const soltar = () => itens().forEach((item) => (item.style.transform = ''))

  return (
    <div ref={dock} className="ferramentas" onPointerMove={ampliar} onPointerLeave={soltar}>
      {children}
    </div>
  )
}
