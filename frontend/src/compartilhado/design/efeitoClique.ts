import { movimentoReduzido } from './movimento'

const CLICAVEIS = 'button, a, [role="button"], [role="menuitem"], [role="option"], label.MuiButton-root'

/** Um anel sai do ponto do clique, e o botão afunda e volta. */
function animar(evento: MouseEvent) {
  if (!(evento.target instanceof Element) || movimentoReduzido()) return
  const alvo = evento.target.closest<HTMLElement>(CLICAVEIS)
  if (!alvo) return

  // Pelo teclado não há posição do mouse, então o anel sai do centro.
  const caixa = alvo.getBoundingClientRect()
  const peloMouse = evento.detail > 0
  const anel = document.createElement('span')
  anel.className = 'anel-clique'
  anel.setAttribute('aria-hidden', 'true')
  anel.style.left = `${peloMouse ? evento.clientX : caixa.x + caixa.width / 2}px`
  anel.style.top = `${peloMouse ? evento.clientY : caixa.y + caixa.height / 2}px`
  document.body.append(anel)
  anel.addEventListener('animationend', () => anel.remove())

  alvo.animate({ scale: [1, 0.93, 1.03, 1] }, { duration: 320, easing: 'ease-out' })
}

/** Liga o efeito em todos os botões. Devolve a função que desliga. */
export function ligarEfeitoClique(): () => void {
  document.addEventListener('click', animar, true)
  return () => document.removeEventListener('click', animar, true)
}
