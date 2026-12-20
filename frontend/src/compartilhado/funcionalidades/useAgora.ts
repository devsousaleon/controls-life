import { useMemo, useSyncExternalStore } from 'react'
import { chaveDoDia } from './tempo'

export interface Agora {
  /** Dia atual, "AAAA-MM-DD". */
  dia: string
  /** Minutos desde a meia-noite. */
  minutos: number
}

const minutoAtual = () => Math.floor(Date.now() / 60_000)

function assinar(aoMudar: () => void) {
  const timer = setInterval(aoMudar, 1000)
  document.addEventListener('visibilitychange', aoMudar)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', aoMudar)
  }
}

/** Relógio da aplicação. Só renderiza de novo quando o minuto muda. */
export function useAgora(): Agora {
  const minuto = useSyncExternalStore(assinar, minutoAtual)
  return useMemo(() => {
    const data = new Date(minuto * 60_000)
    return { dia: chaveDoDia(data), minutos: data.getHours() * 60 + data.getMinutes() }
  }, [minuto])
}
