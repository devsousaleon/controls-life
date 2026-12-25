import { useMediaQuery, type Theme } from '@mui/material'
import { BarChart } from '@mui/x-charts/BarChart'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { useValoresOcultos } from '../../../../../compartilhado/funcionalidades/valoresOcultos'
import { useReais } from '../../../funcionalidades/useReais'
import type { ResumoMes } from '../../../dominio/resumo'
import { CORES } from '../../cores'

const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

const SERIES = [
  { campo: 'ganhos', label: 'Ganhos' },
  { campo: 'gastos', label: 'Gastos' },
  { campo: 'investido', label: 'Investido' },
] as const

export function GraficoAnual({ meses }: { meses: ResumoMes[] }) {
  const reais = useReais()
  const ocultos = useValoresOcultos()
  const estreita = useMediaQuery((tema: Theme) => tema.breakpoints.down('sm'))

  return (
    <BarChart
      height={280}
      hideLegend
      borderRadius={estreita ? 2 : 4}
      grid={{ horizontal: true }}
      margin={{ top: 10, right: 8, bottom: 0, left: 0 }}
      xAxis={[
        {
          scaleType: 'band',
          data: meses.map((m) => m.mes),
          valueFormatter: (mes: string) => {
            const nome = dataDaChave(`${mes}-01`)
              .toLocaleDateString('pt-BR', { month: 'short' })
              .replace('.', '')
            return estreita ? nome.charAt(0).toUpperCase() : nome
          },
          tickLabelInterval: () => true,
          categoryGapRatio: estreita ? 0.2 : 0.4,
          barGapRatio: 0.1,
        },
      ]}
      yAxis={[{ width: 52, valueFormatter: (centavos: number) => (ocultos ? '••' : compacto.format(centavos / 100)) }]}
      series={SERIES.map(({ campo, label }) => ({
        label,
        color: CORES[campo],
        data: meses.map((m) => m[campo]),
        valueFormatter: (centavos: number | null) => reais(centavos ?? 0),
      }))}
    />
  )
}
