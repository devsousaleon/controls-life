import { BarChart } from '@mui/x-charts/BarChart'
import { ChartsReferenceLine } from '@mui/x-charts/ChartsReferenceLine'
import { formatarDuracao } from '../../../../../compartilhado/funcionalidades/tempo'
import { META_DIARIA } from '../../../dominio/jornada'
import type { LinhaHistorico } from '../../../dominio/resumo'

const META_HORAS = META_DIARIA / 60

export function GraficoHoras({ linhas }: { linhas: LinhaHistorico[] }) {
  const maior = Math.max(META_HORAS, ...linhas.map((l) => l.total / 60))

  return (
    <BarChart
      height={260}
      hideLegend
      borderRadius={4}
      grid={{ horizontal: true }}
      margin={{ top: 20, right: 8, bottom: 0, left: 0 }}
      xAxis={[
        {
          scaleType: 'band',
          data: linhas.map((l) => l.data),
          valueFormatter: (data: string) => `${data.slice(8)}/${data.slice(5, 7)}`,
          // Mantém as barras finas mesmo com poucos dias registrados.
          categoryGapRatio: linhas.length < 12 ? 0.8 : 0.5,
        },
      ]}
      yAxis={[{ min: 0, max: Math.ceil(maior / 2) * 2, valueFormatter: (h: number) => `${h}h` }]}
      series={[
        {
          label: 'Trabalhado',
          data: linhas.map((l) => l.total / 60),
          color: 'var(--mui-palette-primary-main)',
          valueFormatter: (h) => formatarDuracao(Math.round((h ?? 0) * 60)),
        },
      ]}
    >
      <ChartsReferenceLine
        y={META_HORAS}
        label={`Meta ${META_HORAS}h`}
        labelAlign="end"
        lineStyle={{ stroke: 'var(--mui-palette-text-secondary)', strokeDasharray: '6 4', strokeWidth: 1.5 }}
        labelStyle={{ fill: 'var(--mui-palette-text-secondary)', fontSize: 12 }}
      />
    </BarChart>
  )
}
