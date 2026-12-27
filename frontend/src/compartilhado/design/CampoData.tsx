import { useState } from 'react'
import { IconButton, InputAdornment, Popover, TextField } from '@mui/material'
import { dataDaChave, interpretarDia } from '../funcionalidades/tempo'
import { IconeCalendario } from './icones'
import { Calendario } from './janela/Calendario'

interface Props {
  label: string
  valor: string
  maximo?: string
  autoFocus?: boolean
  aoMudar: (dia: string) => void
}

/** Dia no formato brasileiro, digitado ou escolhido no calendário. Só avisa quando a data está completa. */
export function CampoData({ label, valor, maximo, autoFocus, aoMudar }: Props) {
  const [rascunho, setRascunho] = useState<string | null>(null)
  const [ancora, setAncora] = useState<HTMLElement | null>(null)

  function confirmar() {
    const dia = rascunho === null ? null : interpretarDia(rascunho)
    if (dia && dia !== valor && (!maximo || dia <= maximo)) aoMudar(dia)
    setRascunho(null)
  }

  return (
    <>
      <TextField
        size="small"
        label={label}
        autoFocus={autoFocus}
        placeholder="dd/mm/aaaa"
        value={rascunho ?? dataDaChave(valor).toLocaleDateString('pt-BR')}
        onChange={(e) => {
          const texto = e.target.value
          setRascunho(texto)
          // Com o ano pela metade, "27/12/20" ainda pode virar 2026.
          const dia = /\d{4}$/.test(texto.trim()) ? interpretarDia(texto) : null
          if (dia && (!maximo || dia <= maximo)) aoMudar(dia)
        }}
        onBlur={confirmar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') confirmar()
        }}
        slotProps={{
          inputLabel: { shrink: true },
          htmlInput: { inputMode: 'numeric', maxLength: 10 },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  edge="end"
                  aria-label={`Abrir calendário: ${label}`}
                  onClick={(e) => setAncora(e.currentTarget)}
                >
                  <IconeCalendario fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
        sx={{ width: '10.5rem' }}
      />
      <Popover
        open={ancora !== null}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 1, p: 1.5, width: 300 } } }}
      >
        <Calendario
          valor={valor}
          maximo={maximo}
          aoEscolher={(dia) => {
            aoMudar(dia)
            setAncora(null)
          }}
        />
      </Popover>
    </>
  )
}
