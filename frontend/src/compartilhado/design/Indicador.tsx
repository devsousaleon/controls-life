import type { ReactNode } from 'react'
import { Typography } from '@mui/material'
import { Cartao } from './Cartao'

interface Props {
  nome: string
  valor: string
  detalhe: string
  /** Dá mais peso ao número principal da tela. */
  destaque?: boolean
  acao?: ReactNode
}

export function Indicador({ nome, valor, detalhe, destaque = false, acao }: Props) {
  return (
    <Cartao>
      <Typography color="textSecondary">{nome}</Typography>
      <Typography
        component="p"
        sx={{
          fontSize: destaque ? 'clamp(2rem, 1.5rem + 2vw, 2.75rem)' : '2rem',
          fontWeight: 700,
          lineHeight: 1.3,
          letterSpacing: '-0.02em',
          overflowWrap: 'anywhere',
          color: destaque ? 'primary.main' : 'text.primary',
        }}
      >
        {valor}
      </Typography>
      <Typography variant="body2" color="textSecondary">
        {detalhe}
      </Typography>
      {acao}
    </Cartao>
  )
}
