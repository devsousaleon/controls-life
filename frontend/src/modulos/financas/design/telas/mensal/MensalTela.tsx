import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import type { ContaPrevista } from '../../../dominio/previsao'
import { resumir } from '../../../dominio/resumo'
import type { Lancamento, Livro } from '../../../dominio/tipos'
import { useReais } from '../../../funcionalidades/useReais'
import { BarrasHorizontais } from '../../componentes/BarrasHorizontais'
import { ProximasContas } from '../../componentes/ProximasContas'
import { CORES } from '../../cores'
import { LancamentosFixos } from './LancamentosFixos'

interface Props {
  livro: Livro
  hoje: string
  titulo: string
  lancamentos: Lancamento[]
  /** Fixos que ainda vão cair. Vazio fora do mês atual. */
  previstas: ContaPrevista[]
  categorias: ReactNode
  lista: ReactNode
}

/** Um mês ou um período livre: resumo à esquerda e lançamentos à direita. */
export function MensalTela({ livro, hoje, titulo, lancamentos, previstas, categorias, lista }: Props) {
  const reais = useReais()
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
            {titulo}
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
            <Typography sx={{ fontWeight: 600 }}>{reais(Math.abs(resumo.sobra))}</Typography>
          </Box>
        </Cartao>
        {previstas.length > 0 && (
          <Cartao>
            <Typography variant="h2" sx={{ mb: 1 }}>
              Ainda este mês
            </Typography>
            <ProximasContas livro={livro} previstas={previstas} />
          </Cartao>
        )}
        {categorias}
        {livro.fixos.length > 0 && <LancamentosFixos fixos={livro.fixos} hoje={hoje} />}
      </Box>
      {lista}
    </Box>
  )
}
