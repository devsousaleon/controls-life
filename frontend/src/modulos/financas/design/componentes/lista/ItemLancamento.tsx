import { Box, ButtonBase, Checkbox, Typography } from '@mui/material'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { efeitoNoCaixa } from '../../../dominio/resumo'
import type { Lancamento, TipoLancamento } from '../../../dominio/tipos'
import { NOMES_TIPO } from '../../../funcionalidades/textos'
import { useReais } from '../../../funcionalidades/useReais'
import { CORES } from '../../cores'

const COR_TIPO: Record<TipoLancamento, string> = {
  gasto: CORES.gastos,
  ganho: CORES.ganhos,
  investimento: CORES.investido,
  resgate: CORES.investido,
}

interface Props {
  lancamento: Lancamento
  /** Dispensada quando a lista já mostra o dia. */
  mostrarData: boolean
  /** null fora do modo de seleção. */
  marcado: boolean | null
  aoClicar: () => void
}

export function ItemLancamento({ lancamento: l, mostrarData, marcado, aoClicar }: Props) {
  const reais = useReais()
  const detalhes = [
    mostrarData &&
      dataDaChave(l.data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }),
    l.categoria,
    l.fixoId && 'Fixo',
    l.observacao,
  ]

  return (
    <Box component="li" sx={{ display: 'flex', alignItems: 'center', borderTop: 1, borderColor: 'divider' }}>
      {marcado !== null && (
        <Checkbox
          checked={marcado}
          onChange={aoClicar}
          slotProps={{ input: { 'aria-label': `Selecionar ${l.nome}` } }}
        />
      )}
      <ButtonBase
        onClick={aoClicar}
        sx={{
          flex: 1,
          minWidth: 0,
          justifyContent: 'space-between',
          gap: 2,
          px: 0.5,
          py: 1.25,
          borderRadius: 1,
          textAlign: 'left',
          '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
        }}
      >
        <Box component="span" sx={{ minWidth: 0 }}>
          <Typography component="span" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
            {l.nome}
          </Typography>
          <Typography component="span" variant="body2" color="textSecondary">
            {detalhes.filter(Boolean).join(', ')}
          </Typography>
        </Box>
        <Box component="span" sx={{ flex: 'none', textAlign: 'right' }}>
          <Typography
            component="span"
            sx={{ display: 'block', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
          >
            {efeitoNoCaixa(l) > 0 ? '+' : '−'} {reais(l.valor)}
          </Typography>
          <Typography component="span" variant="body2" color="textSecondary">
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: 10,
                height: 10,
                mr: 0.75,
                borderRadius: '3px',
                bgcolor: COR_TIPO[l.tipo],
              }}
            />
            {NOMES_TIPO[l.tipo]}
          </Typography>
        </Box>
      </ButtonBase>
    </Box>
  )
}
