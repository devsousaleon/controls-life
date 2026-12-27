import { BarChart } from '@mui/x-charts/BarChart'
import { ChartsReferenceLine } from '@mui/x-charts/ChartsReferenceLine'
import { formatarDuracao } from '../../../../../compartilhado/funcionalidades/tempo'
import type { LinhaHistorico } from '../../../dominio/resumo'

export function GraficoHoras({ linhas }: { linhas: LinhaHistorico[] }) {
  // Com metas diferentes no mês, uma linha só não valeria para todos os dias.
  const metas = new Set(linhas.map((l) => l.meta).filter((meta) => meta > 0))
  const meta = metas.size === 1 ? [...metas][0]! : null
  const maior = Math.max((meta ?? 8 * 60) / 60, ...linhas.map((l) => l.total / 60))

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
      {meta !== null && (
        <ChartsReferenceLine
          y={meta / 60}
          label={`Meta ${formatarDuracao(meta)}`}
          labelAlign="end"
          lineStyle={{ stroke: 'var(--mui-palette-text-secondary)', strokeDasharray: '6 4', strokeWidth: 1.5 }}
          labelStyle={{ fill: 'var(--mui-palette-text-secondary)', fontSize: 12 }}
        />
      )}
    </BarChart>
  )
}
