import { Box } from '@mui/material'
import { variacaoPercentual } from '../../dominio/analise'

interface Props {
  atual: number
  anterior: number
  /** Com o que se compara, como "novembro" ou "2025". */
  referencia: string
  /** Para gastos, subir é ruim; para lucro, subir é bom. */
  subirEhBom: boolean
}

/** "▲ 12% vs. novembro", verde quando melhorou e vermelho quando piorou. */
export function Variacao({ atual, anterior, referencia, subirEhBom }: Props) {
  const variacao = variacaoPercentual(atual, anterior)
  if (variacao === null) return null
  const melhorou = variacao === 0 ? null : variacao > 0 === subirEhBom
  const seta = variacao > 0 ? '▲' : variacao < 0 ? '▼' : '='

  return (
    <Box
      component="p"
      sx={{
        m: 0,
        mt: 1,
        typography: 'body2',
        fontWeight: 600,
        color: melhorou === null ? 'text.secondary' : melhorou ? 'success.main' : 'error.main',
      }}
    >
      <Box component="span" aria-hidden sx={{ mr: 0.5 }}>
        {seta}
      </Box>
      {variacao === 0 ? 'Igual a' : `${variacao > 0 ? 'Subiu' : 'Caiu'} ${Math.abs(variacao)}% em relação a`} {referencia}
    </Box>
  )
}
