import { useMediaQuery, type Theme } from '@mui/material'
import { BarChart } from '@mui/x-charts/BarChart'
import { useDrawingArea, useXScale } from '@mui/x-charts/hooks'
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

/** Fundo colorido atrás das barras do mês escolhido. */
function MesDestacado({ mes }: { mes: string }) {
  const { top, height } = useDrawingArea()
  const escala = useXScale<'band'>()
  const inicio = escala(mes)
  if (inicio === undefined) return null
  return (
    <rect
      x={inicio - (escala.step() - escala.bandwidth()) / 2}
      y={top}
      width={escala.step()}
      height={height}
      rx={8}
      fill="var(--mui-palette-primary-main)"
      opacity={0.2}
      pointerEvents="none"
    />
  )
}

interface Props {
  meses: ResumoMes[]
  escolhido: string | null
  aoEscolher: (mes: string) => void
}

export function GraficoAnual({ meses, escolhido, aoEscolher }: Props) {
  const reais = useReais()
  const ocultos = useValoresOcultos()
  const estreita = useMediaQuery((tema: Theme) => tema.breakpoints.down('sm'))

  return (
    <BarChart
      height={280}
      hideLegend
      onAxisClick={(_, dados) => dados && aoEscolher(String(dados.axisValue))}
      sx={{ cursor: 'pointer' }}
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
    >
      {escolhido && <MesDestacado mes={escolhido} />}
    </BarChart>
  )
}
