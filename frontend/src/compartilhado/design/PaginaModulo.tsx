import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'

interface Props {
  /** Texto, ou um botão que contém o texto quando o título também serve para navegar. */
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
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', mb: 3 }}
      >
        <Box sx={{ mr: 'auto' }}>
          <Typography variant="h1">{titulo}</Typography>
          <Typography color="textSecondary">{descricao}</Typography>
        </Box>
        {acoes}
      </Box>
      {children}
    </>
  )
}
