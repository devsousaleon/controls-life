import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave, formatarData } from '../../../../../compartilhado/funcionalidades/tempo'
import { useReais } from '../../../funcionalidades/useReais'

interface Props {
  meses: { mes: string; valor: number }[]
}

/** Quanto das próximas faturas já está comprometido com parcelas. */
export function ParcelasFuturas({ meses }: Props) {
  const reais = useReais()
  return (
    <Cartao>
      <Typography variant="h2">Parcelas a vencer</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
        O que já está comprometido em cada fatura
      </Typography>
      {meses.map(({ mes, valor }) => (
        <Box
          key={mes}
          sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderTop: 1, borderColor: 'divider' }}
        >
          <Typography>{formatarData(dataDaChave(`${mes}-01`), { month: 'long', year: 'numeric' })}</Typography>
          <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{reais(valor)}</Typography>
        </Box>
      ))}
    </Cartao>
  )
}
