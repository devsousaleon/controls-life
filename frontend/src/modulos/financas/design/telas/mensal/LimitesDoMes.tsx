import { Box, LinearProgress, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { usoDosLimites } from '../../../dominio/resumo'
import type { Lancamento, Livro } from '../../../dominio/tipos'
import { useReais } from '../../../funcionalidades/useReais'

/** A partir daqui a barra muda de cor. */
const PERTO_DO_LIMITE = 0.8

interface Props {
  /** Do mês inteiro. */
  lancamentos: Lancamento[]
  limites: Livro['limites']
}

/** Quanto de cada limite já foi usado no mês. */
export function LimitesDoMes({ lancamentos, limites }: Props) {
  const reais = useReais()
  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Limites do mês
      </Typography>
      {usoDosLimites(lancamentos, limites).map(({ categoria, gasto, limite }) => {
        const uso = gasto / limite
        const sobra = limite - gasto
        return (
          <Box key={categoria} sx={{ py: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
              <Typography sx={{ overflowWrap: 'anywhere' }}>{categoria}</Typography>
              <Typography sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                <strong>{reais(gasto)}</strong> de {reais(limite)}
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              aria-label={`Limite de ${categoria}`}
              value={Math.min(100, uso * 100)}
              color={uso > 1 ? 'error' : uso >= PERTO_DO_LIMITE ? 'warning' : 'primary'}
              sx={{ height: 8, borderRadius: 4, my: 0.75 }}
            />
            <Typography variant="body2" color={uso > 1 ? 'error' : 'textSecondary'}>
              {sobra < 0 ? `Passou ${reais(-sobra)}` : sobra === 0 ? 'Limite atingido' : `Ainda pode gastar ${reais(sobra)}`}
            </Typography>
          </Box>
        )
      })}
    </Cartao>
  )
}
