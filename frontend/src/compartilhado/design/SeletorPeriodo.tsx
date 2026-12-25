import { useState, type ReactNode } from 'react'
import { Box, Button, ButtonBase, IconButton, Popover, Tooltip, Typography } from '@mui/material'
import { useAtalhos } from '../funcionalidades/useAtalhos'
import { Seta } from './Seta'

interface Props {
  titulo: string
  aoAnterior: () => void
  /** Sem função, não há próximo período. */
  aoProximo?: () => void
  /** Sem função, a tela já está no período atual. */
  aoHoje?: () => void
  /** Conteúdo aberto ao clicar no título, para ir direto a um período. */
  children: (fechar: () => void) => ReactNode
}

/** Título da página que também navega entre períodos. Atalhos: setas e H. */
export function SeletorPeriodo({ titulo, aoAnterior, aoProximo, aoHoje, children }: Props) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null)
  useAtalhos({ arrowleft: aoAnterior, arrowright: aoProximo, h: aoHoje })

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', ml: -1 }}>
      <Tooltip title="Anterior (←)">
        <IconButton aria-label="Período anterior" onClick={aoAnterior}>
          <Seta para="esquerda" />
        </IconButton>
      </Tooltip>
      <Typography variant="h1">
        <ButtonBase
          aria-haspopup="dialog"
          aria-expanded={ancora !== null}
          onClick={(e) => setAncora(e.currentTarget)}
          sx={{
            font: 'inherit',
            letterSpacing: 'inherit',
            textAlign: 'left',
            pl: 1,
            borderRadius: 1,
            '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
          }}
        >
          {titulo}
          <Seta para="baixo" />
        </ButtonBase>
      </Typography>
      <Tooltip describeChild title="Próximo (→)">
        <span>
          <IconButton aria-label="Próximo período" disabled={!aoProximo} onClick={aoProximo}>
            <Seta para="direita" />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip describeChild title="Voltar para hoje (H)">
        <span>
          <Button size="small" disabled={!aoHoje} onClick={aoHoje}>
            Hoje
          </Button>
        </span>
      </Tooltip>
      <Popover
        open={ancora !== null}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { role: 'dialog', 'aria-label': 'Escolher período', sx: { p: 2, mt: 0.5 } } }}
      >
        {children(() => setAncora(null))}
      </Popover>
    </Box>
  )
}
