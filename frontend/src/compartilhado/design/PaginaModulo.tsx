import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'
import { useDigitacao } from './digitacao'

interface Props {
  titulo: string
  descricao: string
  acoes?: ReactNode
  /** Quando muda, os textos são digitados de novo. */
  visao?: string
  children: ReactNode
}

/** Estrutura comum a todas as telas: título, descrição, ações e conteúdo. */
export function PaginaModulo({ titulo, descricao, acoes, visao, children }: Props) {
  const pagina = useDigitacao<HTMLDivElement>(visao)
  return (
    <div ref={pagina}>
      <Box
        component="header"
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', mb: 3 }}
      >
        <Box sx={{ mr: 'auto' }}>
          <Typography variant="h1">{titulo}</Typography>
          {/* Fica direto sobre o fundo animado, então usa a cor de maior contraste. */}
          <Typography>{descricao}</Typography>
        </Box>
        {acoes}
      </Box>
      {children}
    </div>
  )
}
