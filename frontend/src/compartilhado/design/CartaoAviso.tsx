import type { ReactNode } from 'react'
import { Paper, Stack, Typography } from '@mui/material'

interface Props {
  titulo: string
  texto: string
  acoes: ReactNode
}

/** Aviso que fica no canto da tela até a pessoa responder. */
export function CartaoAviso({ titulo, texto, acoes }: Props) {
  return (
    <Paper role="alert" elevation={8} sx={{ p: 2.5 }}>
      <Typography variant="h2">{titulo}</Typography>
      <Typography color="textSecondary">{texto}</Typography>
      <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 2, flexWrap: 'wrap' }}>
        {acoes}
      </Stack>
    </Paper>
  )
}
