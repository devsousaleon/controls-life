import { useState } from 'react'
import { Box, ButtonBase, Popover } from '@mui/material'
import { PALETA } from '../../dominio/tipos'

interface Props {
  cor: string
  rotulo: string
  aoEscolher: (cor: string) => void
}

/** Quadradinho com a cor atual; clicar abre as cores para escolher. */
export function SeletorCor({ cor, rotulo, aoEscolher }: Props) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null)

  return (
    <>
      <ButtonBase
        aria-label={`Cor de ${rotulo}`}
        aria-haspopup="dialog"
        onClick={(e) => setAncora(e.currentTarget)}
        sx={{ width: 28, height: 28, flex: 'none', borderRadius: '8px', bgcolor: cor, border: 2, borderColor: 'divider' }}
      />
      <Popover
        open={ancora !== null}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { p: 1.5, borderRadius: '12px' } } }}
      >
        <Box role="radiogroup" aria-label={`Cor de ${rotulo}`} sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 28px)', gap: 1 }}>
          {PALETA.map((opcao) => (
            <ButtonBase
              key={opcao}
              role="radio"
              aria-checked={opcao === cor}
              aria-label={opcao}
              onClick={() => {
                aoEscolher(opcao)
                setAncora(null)
              }}
              sx={{
                width: 28,
                height: 28,
                borderRadius: '8px',
                bgcolor: opcao,
                outline: opcao === cor ? '2px solid' : 'none',
                outlineColor: 'text.primary',
                outlineOffset: 2,
              }}
            />
          ))}
        </Box>
      </Popover>
    </>
  )
}
