import { useState } from 'react'
import { TextField } from '@mui/material'
import { diaValido } from '../funcionalidades/tempo'

interface Props {
  label: string
  valor: string
  maximo?: string
  autoFocus?: boolean
  aoMudar: (dia: string) => void
}

/** Campo de dia que só avisa quando a data está completa, para não atrapalhar quem digita. */
export function CampoData({ label, valor, maximo, autoFocus, aoMudar }: Props) {
  const [rascunho, setRascunho] = useState<string | null>(null)
  return (
    <TextField
      type="date"
      size="small"
      label={label}
      autoFocus={autoFocus}
      value={rascunho ?? valor}
      onChange={(e) => {
        const novo = e.target.value
        setRascunho(novo)
        if (diaValido(novo) && (!maximo || novo <= maximo)) aoMudar(novo)
      }}
      onBlur={() => setRascunho(null)}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: maximo } }}
    />
  )
}
