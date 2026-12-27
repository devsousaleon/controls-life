import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import {
  dataDaChave,
  formatarData,
  formatarDuracao,
  formatarHorario,
  formatarSaldo,
} from '../../../../../compartilhado/funcionalidades/tempo'
import type { LinhaHistorico } from '../../../dominio/resumo'
import { totalDePausas } from '../../../dominio/jornada'
import { ETAPAS } from '../../../dominio/tipos'
import { NOMES_DOS_TIPOS, textoDasPausas } from '../../../funcionalidades/textos'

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
            <TableCell>Pausas</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="right">Saldo</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {linhas.toReversed().map(({ data, dia, total, saldo }) => {
            const nome = formatarData(dataDaChave(data), { weekday: 'short', day: 'numeric' })
            return (
              <TableRow key={data} hover>
                <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>
                  {nome}
                  {(dia.tipo || dia.observacao) && (
                    <Typography variant="body2" color="textSecondary" sx={{ maxWidth: 200 }}>
                      {[dia.tipo && NOMES_DOS_TIPOS[dia.tipo], dia.observacao].filter(Boolean).join(': ')}
                    </Typography>
                  )}
                </TableCell>
                {ETAPAS.map((etapa) => {
                  const horario = dia[etapa]
                  return (
                    <TableCell key={etapa}>
                      {horario === undefined ? '--' : formatarHorario(horario)}
                      {dia.manuais?.includes(etapa) && (
                        <span title="Corrigido à mão" aria-label="corrigido à mão">
                          *
                        </span>
                      )}
                    </TableCell>
                  )
                })}
                <TableCell title={textoDasPausas(dia)}>
                  {dia.pausas ? formatarDuracao(totalDePausas(dia)) : '--'}
                </TableCell>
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
