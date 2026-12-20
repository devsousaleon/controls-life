import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import { dataDaChave } from '../../../../compartilhado/funcionalidades/tempo'
import { formatarDecimal, formatarReais } from '../../dominio/dinheiro'
import type { Conferencia, Saldos } from '../../dominio/tipos'
import { ajustarSaldos } from '../../funcionalidades/acoes'
import { validarSaldos, type ErrosSaldos } from '../../validacao/validarSaldos'

const CAMPOS = [
  { id: 'caixa', nome: 'Em caixa', ajuda: 'O que está disponível para Pix agora.' },
  { id: 'investido', nome: 'Total investido', ajuda: 'Caixinhas e outros investimentos, já com rendimento.' },
] as const

interface Props {
  hoje: string
  atuais: Saldos
  conferencias: Conferencia[]
  aoFechar: () => void
}

/** "+R$ 12,00" quando o banco tinha mais do que o app; "−R$ 12,00" quando tinha menos. */
function Diferenca({ nome, conferencia, campo }: { nome: string; conferencia: Conferencia; campo: keyof Saldos }) {
  const diferenca = conferencia.informado[campo] - conferencia.calculado[campo]
  return (
    <Typography variant="body2" component="span" sx={{ display: 'block' }}>
      {nome}:{' '}
      <Box
        component="span"
        sx={{ fontWeight: 600, color: Math.abs(diferenca) < 100 ? 'success.main' : 'warning.main' }}
      >
        {Math.abs(diferenca) < 100
          ? 'bateu'
          : `${diferenca > 0 ? '+' : '−'}${formatarReais(Math.abs(diferenca))}`}
      </Box>
    </Typography>
  )
}

/** Últimas conferências: quanto o app tinha se afastado do banco em cada ajuste. */
function Historico({ conferencias }: { conferencias: Conferencia[] }) {
  if (conferencias.length === 0) return null
  return (
    <Box>
      <Typography sx={{ fontWeight: 600 }}>Conferências anteriores</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
        Quanto o banco tinha a mais (+) ou a menos (−) do que o app calculou. Uma diferença que cresce
        indica lançamentos faltando ou rendimentos não registrados.
      </Typography>
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, maxHeight: 220, overflowY: 'auto' }}>
        {conferencias
          .toReversed()
          .slice(0, 12)
          .map((c, i) => (
            <Box
              component="li"
              key={`${c.data}-${i}`}
              sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderTop: 1, borderColor: 'divider' }}
            >
              <Typography variant="body2" color="textSecondary">
                {dataDaChave(c.data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })}
              </Typography>
              <Box sx={{ textAlign: 'right' }}>
                <Diferenca nome="Caixa" conferencia={c} campo="caixa" />
                <Diferenca nome="Investido" conferencia={c} campo="investido" />
              </Box>
            </Box>
          ))}
      </Box>
    </Box>
  )
}

/** Informa quanto há de verdade no banco, no começo ou para corrigir diferenças. */
export function SaldosDialog({ hoje, atuais, conferencias, aoFechar }: Props) {
  const [form, setForm] = useState({
    caixa: formatarDecimal(Math.max(0, atuais.caixa)),
    investido: formatarDecimal(Math.max(0, atuais.investido)),
  })
  const [erros, setErros] = useState<ErrosSaldos>({})

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = validarSaldos(form)
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    ajustarSaldos(resultado.saldos, hoje)
    aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>Quanto você tem hoje</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
          <Typography color="textSecondary">
            Copie os valores do seu banco. O ajuste não conta como ganho nem como gasto.
          </Typography>
          {CAMPOS.map(({ id, nome, ajuda }) => (
            <TextField
              key={id}
              label={`${nome} (R$)`}
              value={form[id]}
              error={Boolean(erros[id])}
              helperText={erros[id] ?? ajuda}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                setForm({ ...form, [id]: e.target.value })
                setErros({})
              }}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          ))}
          <Historico conferencias={conferencias} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={aoFechar}>Cancelar</Button>
          <Button type="submit" variant="contained">
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
