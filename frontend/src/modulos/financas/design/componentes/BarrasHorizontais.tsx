import { Box, Typography } from '@mui/material'
import { useReais } from '../../funcionalidades/useReais'

export interface Barra {
  nome: string
  valor: number
  cor: string
}

/** Comparação de valores em barras, com o número ao lado de cada uma. */
export function BarrasHorizontais({ barras }: { barras: Barra[] }) {
  const reais = useReais()
  const maior = Math.max(1, ...barras.map((b) => b.valor))

  return (
    <Box
      component="ul"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto minmax(40px, 1fr) auto',
        columnGap: 1.5,
        rowGap: 1.5,
        alignItems: 'center',
        listStyle: 'none',
        m: 0,
        p: 0,
      }}
    >
      {barras.map(({ nome, valor, cor }) => (
        <Box component="li" key={nome} sx={{ display: 'contents' }}>
          <Typography component="span">{nome}</Typography>
          <Box
            component="span"
            sx={{
              height: 14,
              width: `${(Math.max(0, valor) / maior) * 100}%`,
              bgcolor: cor,
              borderRadius: '0 4px 4px 0',
            }}
          />
          <Typography
            component="span"
            sx={{ fontWeight: 600, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
          >
            {reais(valor)}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
