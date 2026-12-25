import type { ReactNode } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { useDigitacao } from '../../../../../compartilhado/design/digitacao'

interface Props {
  nome: string
  /** Vai para a visão mensal, onde dá para escolher o dia. */
  aoAbrir: () => void
  aoFechar: () => void
  children: ReactNode
}

/** Detalhe do mês clicado na visão anual. */
export function MesDoAno({ nome, aoAbrir, aoFechar, children }: Props) {
  const mes = useDigitacao<HTMLDivElement>()
  return (
    <Box
      ref={mes}
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: 1.5,
        '@keyframes surgir': { from: { opacity: 0, transform: 'translateY(16px)' } },
        animation: 'surgir 320ms ease-out',
      }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <Typography variant="h2" sx={{ mr: 'auto', fontSize: '1.375rem', fontWeight: 700 }}>
          {nome}
        </Typography>
        <Box sx={{ bgcolor: 'background.paper', borderRadius: 1 }}>
          <Button onClick={aoAbrir}>Abrir no mensal</Button>
          <Button onClick={aoFechar}>Ver o ano inteiro</Button>
        </Box>
      </Box>
      {children}
    </Box>
  )
}
