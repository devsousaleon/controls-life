import { useState } from 'react'
import { formatarHorario, interpretarHorario, lerHorario } from '../../funcionalidades/tempo'
import { CampoBloco } from './CampoBloco'

const PASSO = 5

interface Props {
  rotulo: string
  nome?: string
  semRotulo?: boolean
  valor: string
  erro?: string | boolean
  autoFocus?: boolean
  /** Recebe "HH:MM" ou, se não for um horário, o texto digitado. */
  aoMudar: (valor: string) => void
}

/** Horário em 24 horas. Aceita "730" e "7h30"; as setas mudam de 5 em 5 minutos. */
export function CampoHorario({ aoMudar, autoFocus, ...campo }: Props) {
  const [rascunho, setRascunho] = useState<string | null>(null)
  return (
    <CampoBloco
      {...campo}
      valor={rascunho ?? campo.valor}
      entrada={{
        autoFocus,
        placeholder: '--:--',
        inputMode: 'text',
        maxLength: 5,
        onFocus: (e) => e.target.select(),
        onChange: (e) => {
          setRascunho(e.target.value)
          aoMudar(interpretarHorario(e.target.value))
        },
        onBlur: () => setRascunho(null),
        onKeyDown: (e) => {
          const sentido = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
          const minutos = lerHorario(campo.valor)
          if (!sentido || minutos === null) return
          e.preventDefault()
          setRascunho(null)
          aoMudar(formatarHorario((minutos + sentido * PASSO + 1440) % 1440))
        },
      }}
    />
  )
}
