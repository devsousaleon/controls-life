import { useEffect, useRef } from 'react'

/** Teclas em minúsculas, como "n", "/" ou "arrowleft". Sem ação, a tecla é ignorada. */
export type Atalhos = Record<string, (() => void) | undefined>

const ONDE_SE_DIGITA = 'input:not([type="checkbox"]), textarea, select, [contenteditable="true"], [role="combobox"], svg'

/** Atalhos de uma tecla. Não valem enquanto a pessoa digita nem com uma janela aberta. */
export function useAtalhos(atalhos: Atalhos) {
  const atuais = useRef(atalhos)
  useEffect(() => {
    atuais.current = atalhos
  })

  useEffect(() => {
    function ouvir(evento: KeyboardEvent) {
      if (evento.defaultPrevented || evento.ctrlKey || evento.altKey || evento.metaKey) return
      if (evento.target instanceof Element && evento.target.closest(ONDE_SE_DIGITA)) return
      if (document.querySelector('.MuiModal-root')) return
      const acao = atuais.current[evento.key.toLowerCase()]
      if (!acao) return
      evento.preventDefault()
      acao()
    }
    window.addEventListener('keydown', ouvir)
    return () => window.removeEventListener('keydown', ouvir)
  }, [])
}
