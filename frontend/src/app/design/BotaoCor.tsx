import { useState } from 'react'
import { Box, ButtonBase, IconButton, Popover, Tooltip, Typography } from '@mui/material'
import { IconePaleta } from '../../compartilhado/design/icones'
import { CORES_DO_SISTEMA, escolherCor, useCor } from './cor'

/** Troca a cor de destaque de todo o sistema. */
export function BotaoCor() {
  const atual = useCor()
  const [ancora, setAncora] = useState<HTMLElement | null>(null)

  return (
    <>
      <Tooltip title="Cor do sistema">
        <IconButton
          aria-label="Cor do sistema"
          aria-haspopup="dialog"
          onClick={(e) => setAncora(e.currentTarget)}
        >
          <IconePaleta />
        </IconButton>
      </Tooltip>
      <Popover
        open={ancora !== null}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        slotProps={{ paper: { role: 'dialog', 'aria-label': 'Cor do sistema', sx: { p: 2, mt: 1, borderRadius: '14px' } } }}
      >
        <Typography sx={{ fontWeight: 600, mb: 1 }}>Cor do sistema</Typography>
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          {CORES_DO_SISTEMA.map(({ id, nome, claro, escuro }) => (
            <ButtonBase
              key={id}
              aria-pressed={id === atual}
              onClick={() => escolherCor(id)}
              sx={{
                display: 'grid',
                justifyItems: 'center',
                gap: 0.5,
                width: 68,
                py: 1,
                borderRadius: '10px',
                bgcolor: id === atual ? 'action.selected' : undefined,
                '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
                '&:hover .amostra': { transform: 'scale(1.12)' },
              }}
            >
              <Box
                component="span"
                className="amostra"
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  bgcolor: `light-dark(${claro}, ${escuro})`,
                  outline: id === atual ? '2px solid' : 'none',
                  outlineColor: 'text.primary',
                  outlineOffset: 2,
                  transition: 'transform 160ms',
                }}
              />
              <Typography component="span" variant="body2">
                {nome}
              </Typography>
            </ButtonBase>
          ))}
        </Box>
      </Popover>
    </>
  )
}
