import { useState, type ReactNode } from 'react'
import { IconButton, Popover, Tooltip, Typography } from '@mui/material'

interface Props {
  nome: string
  icone: ReactNode
  largura?: number
  children: (fechar: () => void) => ReactNode
}

/** Ícone do painel do topo que abre um submenu logo abaixo. */
export function BotaoSubmenu({ nome, icone, largura, children }: Props) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null)
  const fechar = () => setAncora(null)

  return (
    <>
      <Tooltip title={nome}>
        <IconButton aria-label={nome} aria-haspopup="dialog" onClick={(e) => setAncora(e.currentTarget)}>
          {icone}
        </IconButton>
      </Tooltip>
      <Popover
        open={ancora !== null}
        anchorEl={ancora}
        onClose={fechar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': nome,
            sx: { p: 2, mt: 1, width: largura, maxWidth: 'calc(100% - 32px)', borderRadius: '14px' },
          },
        }}
      >
        <Typography sx={{ fontWeight: 600, mb: 1 }}>{nome}</Typography>
        {children(fechar)}
      </Popover>
    </>
  )
}
