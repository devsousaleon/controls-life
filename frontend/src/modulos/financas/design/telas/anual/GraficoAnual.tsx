import { BarChart } from '@mui/x-charts/BarChart'
import type { ResumoMes } from '../../../dominio/resumo'
import { useReais } from '../../../funcionalidades/useReais'
import { CORES } from '../../cores'
import { useEixos } from './useEixos'

const SERIES = [
  { campo: 'ganhos', label: 'Ganhos' },
  { campo: 'gastos', label: 'Gastos' },
  { campo: 'investido', label: 'Investido' },
] as const

interface Props {
  meses: ResumoMes[]
  /** Recebe o mês clicado, "AAAA-MM". */
  aoAbrirMes: (mes: string) => void
}

export function GraficoAnual({ meses, aoAbrirMes }: Props) {
  const reais = useReais()
  const { estreita, eixoMeses, eixoValores } = useEixos(meses.map((m) => m.mes))

  return (
    <BarChart
      height={280}
      hideLegend
      borderRadius={estreita ? 2 : 4}
      grid={{ horizontal: true }}
      margin={{ top: 10, right: 8, bottom: 0, left: 0 }}
      sx={{ cursor: 'pointer' }}
      onAxisClick={(_, dados) => {
        if (typeof dados?.axisValue === 'string') aoAbrirMes(dados.axisValue)
      }}
      xAxis={[
        { ...eixoMeses, scaleType: 'band', categoryGapRatio: estreita ? 0.2 : 0.4, barGapRatio: 0.1 },
      ]}
      yAxis={[eixoValores]}
      series={SERIES.map(({ campo, label }) => ({
        label,
        color: CORES[campo],
        data: meses.map((m) => m[campo]),
        valueFormatter: (centavos: number | null) => reais(centavos ?? 0),
      }))}
    />
  )
}
