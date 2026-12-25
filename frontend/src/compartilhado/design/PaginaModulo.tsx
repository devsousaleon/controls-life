import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'

interface Props {
  /** Um texto ou um `SeletorPeriodo`, que já traz o próprio título. */
  titulo: ReactNode
  descricao: string
  acoes?: ReactNode
  children: ReactNode
}

/** Estrutura comum a todas as telas: título, descrição, ações e conteúdo. */
export function PaginaModulo({ titulo, descricao, acoes, children }: Props) {
  return (
    <>
      <Box
        component="header"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 2,
          alignItems: 'center',
          mb: 1.5,
          py: 1.5,
          // Em telas estreitas as ações quebram em várias linhas e tomariam espaço demais.
          position: { md: 'sticky' },
          top: 0,
          zIndex: 10,
          bgcolor: 'background.default',
        }}
      >
        <Box sx={{ mr: 'auto' }}>
          {typeof titulo === 'string' ? <Typography variant="h1">{titulo}</Typography> : titulo}
          <Typography color="textSecondary">{descricao}</Typography>
        </Box>
        {acoes}
      </Box>
      {children}
    </>
  )
}
