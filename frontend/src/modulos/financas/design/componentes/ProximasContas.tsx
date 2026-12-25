import { Box, Typography } from '@mui/material'
import { dataDaChave } from '../../../../compartilhado/funcionalidades/tempo'
import { caixaPrevisto, type ContaPrevista } from '../../dominio/previsao'
import { efeitoNoCaixa } from '../../dominio/resumo'
import type { Livro } from '../../dominio/tipos'
import { useReais } from '../../funcionalidades/useReais'

/** O que ainda vai cair neste mês e quanto deve ficar em caixa depois. */
export function ProximasContas({ livro, previstas }: { livro: Livro; previstas: ContaPrevista[] }) {
  const reais = useReais()
  const caixa = caixaPrevisto(livro, previstas)

  return (
    <>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {previstas.map(({ fixo, data }) => (
          <Box
            component="li"
            key={fixo.id}
            sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderTop: 1, borderColor: 'divider' }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ overflowWrap: 'anywhere' }}>{fixo.nome}</Typography>
              <Typography variant="body2" color="textSecondary">
                {dataDaChave(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
              </Typography>
            </Box>
            <Typography sx={{ flex: 'none', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
              {efeitoNoCaixa(fixo) > 0 ? '+' : '−'} {reais(fixo.valor)}
            </Typography>
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
        <Typography color="textSecondary">Em caixa depois disso</Typography>
        <Typography sx={{ fontWeight: 600, color: caixa < 0 ? 'warning.main' : undefined }}>{reais(caixa)}</Typography>
      </Box>
    </>
  )
}
