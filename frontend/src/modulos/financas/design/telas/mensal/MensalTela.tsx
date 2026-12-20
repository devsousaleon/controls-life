import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { formatarReais } from '../../../dominio/dinheiro'
import { resumir } from '../../../dominio/resumo'
import type { Lancamento, LancamentoFixo } from '../../../dominio/tipos'
import { BarrasHorizontais } from '../../componentes/BarrasHorizontais'
import { CartaoCategorias } from '../../componentes/CartaoCategorias'
import { CORES } from '../../cores'
import { LancamentosFixos } from './LancamentosFixos'
import { ListaLancamentos } from './ListaLancamentos'

interface Props {
  mes: string
  lancamentos: Lancamento[]
  fixos: LancamentoFixo[]
  aoEditar: (lancamento: Lancamento) => void
}

export function MensalTela({ mes, lancamentos, fixos, aoEditar }: Props) {
  const resumo = resumir(lancamentos)

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2.5,
        alignItems: 'start',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1.2fr)' },
      }}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        <Cartao>
          <Typography variant="h2" sx={{ mb: 2 }}>
            Resumo do mês
          </Typography>
          <BarrasHorizontais
            barras={[
              { nome: 'Ganhos', valor: resumo.ganhos, cor: CORES.ganhos },
              { nome: 'Gastos', valor: resumo.gastos, cor: CORES.gastos },
              { nome: 'Investido', valor: resumo.investido, cor: CORES.investido },
            ]}
          />
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              mt: 2,
              pt: 2,
              borderTop: 1,
              borderColor: 'divider',
            }}
          >
            <Typography color="textSecondary">
              {resumo.sobra < 0 ? 'Saiu do caixa' : 'Sobrou no caixa'}
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>{formatarReais(Math.abs(resumo.sobra))}</Typography>
          </Box>
        </Cartao>
        <CartaoCategorias lancamentos={lancamentos} />
        {fixos.length > 0 && <LancamentosFixos fixos={fixos} />}
      </Box>
      <ListaLancamentos key={mes} lancamentos={lancamentos} periodo={mes} aoEditar={aoEditar} />
    </Box>
  )
}
