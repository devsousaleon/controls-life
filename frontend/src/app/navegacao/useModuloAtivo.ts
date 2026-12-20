import { useSyncExternalStore } from 'react'
import { modulos, type Modulo } from './modulos'

function assinar(aoMudar: () => void) {
  window.addEventListener('hashchange', aoMudar)
  return () => window.removeEventListener('hashchange', aoMudar)
}

/**
 * O módulo ativo vem da URL (ex.: #/rotina). Assim ele sobrevive ao recarregar
 * a página e os botões voltar/avançar do navegador funcionam.
 */
export function useModuloAtivo(): Modulo {
  const hash = useSyncExternalStore(assinar, () => window.location.hash)
  return modulos.find((m) => hash === `#/${m.id}`) ?? modulos[0]
}
