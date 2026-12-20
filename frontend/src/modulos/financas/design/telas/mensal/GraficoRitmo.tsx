import { Typography } from '@mui/material'
import { LineChart } from '@mui/x-charts/LineChart'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave, somarMeses } from '../../../../../compartilhado/funcionalidades/tempo'
import { gastosAcumulados } from '../../../dominio/analise'
import { formatarReais } from '../../../dominio/dinheiro'
import type { Lancamento } from '../../../dominio/tipos'
import { CORES } from '../../cores'

const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const nomeDoMes = (mes: string) => dataDaChave(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'long' })

interface Props {
  mes: string
  hoje: string
  todos: Lancamento[]
}

/** Gastos somados dia a dia, comparados com a mesma curva do mês anterior. */
export default function GraficoRitmo({ mes, hoje, todos }: Props) {
  const anterior = somarMeses(mes, -1)
  const deste = gastosAcumulados(todos, mes)
  const doAnterior = gastosAcumulados(todos, anterior)
  // No mês atual, a linha para no dia de hoje.
  const ultimoDia = hoje.startsWith(`${mes}-`) ? Number(hoje.slice(8)) : deste.length
  const dias = Array.from({ length: Math.max(deste.length, doAnterior.length) }, (_, i) => i + 1)
  const ateHoje = deste[ultimoDia - 1] ?? 0
  const anteriorAteHoje = doAnterior[Math.min(ultimoDia, doAnterior.length) - 1] ?? 0
  const diferenca = ateHoje - anteriorAteHoje
  const emAndamento = ultimoDia < deste.length

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 0.5 }}>
        Gastos ao longo do mês
      </Typography>
      <Typography variant="body2" color="textSecondary">
        {anteriorAteHoje === 0
          ? `Nada gasto em ${nomeDoMes(anterior)} para comparar.`
          : `${emAndamento ? `Até o dia ${ultimoDia}` : 'No mês todo'}, ${formatarReais(Math.abs(diferenca))} ${
              diferenca > 0 ? 'a mais' : 'a menos'
            } que ${emAndamento ? 'no mesmo dia de' : 'em'} ${nomeDoMes(anterior)}.`}
      </Typography>
      <LineChart
        height={220}
        grid={{ horizontal: true }}
        margin={{ top: 16, right: 8, bottom: 0, left: 0 }}
        slotProps={{ legend: { position: { vertical: 'top', horizontal: 'end' } } }}
        xAxis={[
          {
            data: dias,
            scaleType: 'point',
            valueFormatter: (dia: number, contexto) => (contexto.location === 'tick' ? String(dia) : `Dia ${dia}`),
            tickInterval: (dia: number) => dia === 1 || dia % 5 === 0,
          },
        ]}
        yAxis={[{ width: 52, valueFormatter: (centavos: number) => compacto.format(centavos / 100) }]}
        series={[
          {
            id: 'deste',
            label: nomeDoMes(mes).replace(/^./, (c) => c.toUpperCase()),
            color: CORES.gastos,
            showMark: false,
            data: dias.map((dia) => (dia <= ultimoDia ? (deste[dia - 1] ?? null) : null)),
            valueFormatter: (centavos) => (centavos === null ? '—' : formatarReais(centavos)),
          },
          {
            id: 'anterior',
            label: nomeDoMes(anterior).replace(/^./, (c) => c.toUpperCase()),
            color: '#8a8f98',
            showMark: false,
            data: dias.map((dia) => doAnterior[dia - 1] ?? null),
            valueFormatter: (centavos) => (centavos === null ? '—' : formatarReais(centavos)),
          },
        ]}
        sx={{ '& path[data-series="anterior"]': { strokeDasharray: '5 4' } }}
      />
    </Cartao>
  )
}
