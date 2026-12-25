import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material'
import {
  dataDaChave,
  formatarData,
  formatarDuracao,
  formatarHorario,
  formatarSaldo,
} from '../../../../../compartilhado/funcionalidades/tempo'
import type { LinhaHistorico } from '../../../dominio/resumo'
import { ETAPAS } from '../../../dominio/tipos'

interface Props {
  linhas: LinhaHistorico[]
  hoje: string
  aoCorrigir: (data: string) => void
}

export function TabelaRegistros({ linhas, hoje, aoCorrigir }: Props) {
  return (
    <TableContainer>
      <Table sx={{ minWidth: 720, fontVariantNumeric: 'tabular-nums' }}>
        <TableHead>
          <TableRow>
            <TableCell>Dia</TableCell>
            <TableCell>Entrada</TableCell>
            <TableCell>Almoço</TableCell>
            <TableCell>Volta</TableCell>
            <TableCell>Saída</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="right">Saldo</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {linhas.toReversed().map(({ data, dia, total, saldo }) => {
            const nome = formatarData(dataDaChave(data), { weekday: 'short', day: 'numeric' })
            return (
              <TableRow
                key={data}
                hover
                sx={
                  saldo === null && data !== hoje
                    ? { bgcolor: 'color-mix(in srgb, var(--mui-palette-warning-main) 12%, transparent)' }
                    : undefined
                }
              >
                <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>
                  {nome}
                </TableCell>
                {ETAPAS.map((etapa) => {
                  const horario = dia[etapa]
                  return (
                    <TableCell key={etapa}>
                      {horario === undefined ? '--' : formatarHorario(horario)}
                    </TableCell>
                  )
                })}
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  {formatarDuracao(total)}
                </TableCell>
                <TableCell align="right">
                  {saldo !== null
                    ? formatarSaldo(saldo)
                    : data === hoje
                      ? 'Em andamento'
                      : 'Incompleto'}
                </TableCell>
                <TableCell align="right">
                  <Button size="small" aria-label={`Corrigir ${nome}`} onClick={() => aoCorrigir(data)}>
                    Corrigir
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
