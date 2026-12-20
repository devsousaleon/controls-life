import { Typography } from '@mui/material'
import { LineChart } from '@mui/x-charts/LineChart'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { saldosPorMes } from '../../../dominio/analise'
import { formatarReais } from '../../../dominio/dinheiro'
import type { Livro } from '../../../dominio/tipos'
import { CORES } from '../../cores'

const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const emReais = (centavos: number | null) => (centavos === null ? '—' : formatarReais(centavos))

interface Props {
  livro: Livro
  ano: string
  mesAtual: string
}

/** Como o caixa e o total investido terminaram cada mês do ano. */
export function GraficoSaldos({ livro, ano, mesAtual }: Props) {
  const saldos = saldosPorMes(livro, ano, mesAtual)
  const meses = Array.from({ length: 12 }, (_, i) => `${ano}-${String(i + 1).padStart(2, '0')}`)
  const ultimo = saldos.findLast((s) => s !== null)
  const primeiro = saldos.find((s) => s !== null)
  const crescimento = ultimo && primeiro ? ultimo.caixa + ultimo.investido - (primeiro.caixa + primeiro.investido) : 0

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 0.5 }}>
        Evolução do caixa e do investido
      </Typography>
      <Typography variant="body2" color="textSecondary">
        Saldo no fim de cada mês. Desde o fim de janeiro, o patrimônio {crescimento >= 0 ? 'cresceu' : 'caiu'}{' '}
        {formatarReais(Math.abs(crescimento))}.
      </Typography>
      <LineChart
        height={240}
        grid={{ horizontal: true }}
        margin={{ top: 16, right: 8, bottom: 0, left: 0 }}
        slotProps={{ legend: { position: { vertical: 'top', horizontal: 'end' } } }}
        xAxis={[
          {
            data: meses,
            scaleType: 'point',
            valueFormatter: (mes: string, contexto) => {
              const data = dataDaChave(`${mes}-01`)
              return contexto.location === 'tick'
                ? data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
                : `Fim de ${data.toLocaleDateString('pt-BR', { month: 'long' })}`
            },
          },
        ]}
        yAxis={[{ width: 52, valueFormatter: (centavos: number) => compacto.format(centavos / 100) }]}
        series={[
          {
            label: 'Caixa',
            color: CORES.ganhos,
            data: saldos.map((s) => s?.caixa ?? null),
            valueFormatter: emReais,
          },
          {
            label: 'Investido',
            color: CORES.investido,
            data: saldos.map((s) => s?.investido ?? null),
            valueFormatter: emReais,
          },
        ]}
      />
    </Cartao>
  )
}
