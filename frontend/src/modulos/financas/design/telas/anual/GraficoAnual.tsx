import { useMediaQuery, type Theme } from '@mui/material'
import { BarPlot } from '@mui/x-charts/BarChart'
import { ChartsAxisHighlight } from '@mui/x-charts/ChartsAxisHighlight'
import { ChartsContainer } from '@mui/x-charts/ChartsContainer'
import { ChartsGrid } from '@mui/x-charts/ChartsGrid'
import { ChartsReferenceLine } from '@mui/x-charts/ChartsReferenceLine'
import { ChartsTooltip } from '@mui/x-charts/ChartsTooltip'
import { ChartsXAxis } from '@mui/x-charts/ChartsXAxis'
import { ChartsYAxis } from '@mui/x-charts/ChartsYAxis'
import { LinePlot, MarkPlot } from '@mui/x-charts/LineChart'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { formatarReais } from '../../../dominio/dinheiro'
import type { ResumoMes } from '../../../dominio/resumo'
import { CORES } from '../../cores'

const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const emReais = (centavos: number | null) => (centavos === null ? '—' : formatarReais(centavos))

const BARRAS = [
  { campo: 'ganhos', label: 'Ganhos' },
  { campo: 'gastos', label: 'Gastos' },
  { campo: 'investido', label: 'Investido' },
] as const

interface Props {
  meses: ResumoMes[]
  /** Clicar num mês abre esse mês na visão mensal. */
  aoAbrirMes: (mes: string) => void
}

/** Barras de ganhos, gastos e investido por mês, com a linha do lucro por cima. */
export function GraficoAnual({ meses, aoAbrirMes }: Props) {
  const estreita = useMediaQuery((tema: Theme) => tema.breakpoints.down('sm'))

  return (
    <ChartsContainer
      height={300}
      margin={{ top: 10, right: 8, bottom: 0, left: 0 }}
      onAxisClick={(_, dados) => {
        const mes = meses[dados?.dataIndex ?? -1]
        if (mes) aoAbrirMes(mes.mes)
      }}
      xAxis={[
        {
          id: 'meses',
          scaleType: 'band',
          data: meses.map((m) => m.mes),
          valueFormatter: (mes: string, contexto) => {
            const data = dataDaChave(`${mes}-01`)
            if (contexto.location !== 'tick') return data.toLocaleDateString('pt-BR', { month: 'long' })
            const nome = data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
            return estreita ? nome.charAt(0).toUpperCase() : nome
          },
          tickLabelInterval: () => true,
          categoryGapRatio: estreita ? 0.2 : 0.4,
          barGapRatio: 0.1,
        },
      ]}
      yAxis={[{ id: 'valores', width: 52, valueFormatter: (centavos: number) => compacto.format(centavos / 100) }]}
      series={[
        ...BARRAS.map(({ campo, label }) => ({
          type: 'bar' as const,
          label,
          color: CORES[campo],
          data: meses.map((m) => m[campo]),
          valueFormatter: emReais,
        })),
        {
          type: 'line' as const,
          id: 'lucro',
          label: 'Lucro',
          color: CORES.lucro,
          // Meses sem lançamento ficam sem ponto, para a linha não cair a zero.
          data: meses.map((m) => (m.temRegistro ? m.ganhos - m.gastos : null)),
          valueFormatter: emReais,
        },
      ]}
      sx={{ cursor: 'pointer' }}
    >
      <ChartsGrid horizontal />
      <BarPlot borderRadius={estreita ? 2 : 4} />
      <ChartsReferenceLine y={0} lineStyle={{ stroke: '#8a8f98' }} />
      <LinePlot />
      <MarkPlot />
      <ChartsAxisHighlight x="band" />
      <ChartsXAxis axisId="meses" />
      <ChartsYAxis axisId="valores" />
      <ChartsTooltip />
    </ChartsContainer>
  )
}
