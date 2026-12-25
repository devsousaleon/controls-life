import { useSyncExternalStore } from 'react'
import { paginas, type Pagina } from './paginas'

function assinar(aoMudar: () => void) {
  window.addEventListener('hashchange', aoMudar)
  return () => window.removeEventListener('hashchange', aoMudar)
}

/**
 * A página ativa vem da URL (ex.: #/rotina). Assim ela sobrevive ao recarregar
 * a página e os botões voltar/avançar do navegador funcionam.
 */
export function usePaginaAtiva(): Pagina {
  const hash = useSyncExternalStore(assinar, () => window.location.hash)
  return paginas.find((p) => hash === `#/${p.id}`) ?? paginas[0]
}
