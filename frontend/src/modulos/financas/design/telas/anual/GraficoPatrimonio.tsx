import { LineChart } from '@mui/x-charts/LineChart'
import type { PatrimonioMes } from '../../../dominio/previsao'
import { useReais } from '../../../funcionalidades/useReais'
import { useEixos } from './useEixos'

/** Caixa mais investido no fim de cada mês. O detalhe de cada parte aparece ao passar o mouse. */
export function GraficoPatrimonio({ meses }: { meses: PatrimonioMes[] }) {
  const reais = useReais()
  const { eixoMeses, eixoValores } = useEixos(meses.map((m) => m.mes))

  return (
    <LineChart
      height={240}
      hideLegend
      grid={{ horizontal: true }}
      margin={{ top: 10, right: 8, bottom: 0, left: 0 }}
      xAxis={[{ ...eixoMeses, scaleType: 'band' }]}
      yAxis={[eixoValores]}
      series={[
        {
          label: 'Patrimônio',
          color: 'var(--mui-palette-primary-main)',
          curve: 'linear',
          showMark: true,
          data: meses.map((m) => m.total),
          valueFormatter: (total, { dataIndex }) => {
            const mes = meses[dataIndex]
            if (total === null || !mes) return null
            return `${reais(total)} (caixa ${reais(mes.caixa ?? 0)}, investido ${reais(mes.investido ?? 0)})`
          },
        },
      ]}
    />
  )
}
