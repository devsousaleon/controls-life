import { Paper, type PaperProps } from '@mui/material'

export function Cartao({ sx = [], ...props }: PaperProps) {
  return (
    <Paper
      elevation={0}
      {...props}
      sx={[{ p: { xs: 2, sm: 3 }, borderRadius: '14px' }, ...(Array.isArray(sx) ? sx : [sx])]}
    />
  )
}
