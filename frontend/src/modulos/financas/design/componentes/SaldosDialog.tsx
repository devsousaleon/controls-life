import { useState, type FormEvent } from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import { formatarDecimal } from '../../dominio/dinheiro'
import type { Saldos } from '../../dominio/tipos'
import { ajustarSaldos } from '../../funcionalidades/acoes'
import { validarSaldos, type ErrosSaldos } from '../../validacao/validarSaldos'

const CAMPOS = [
  { id: 'caixa', nome: 'Em caixa', ajuda: 'O que está disponível para Pix agora. Se estiver negativo, use o sinal de menos.' },
  { id: 'investido', nome: 'Total investido', ajuda: 'Caixinhas e outros investimentos, já com rendimento.' },
] as const

interface Props {
  atuais: Saldos
  aoFechar: () => void
}

/** Informa quanto há de verdade no banco, no começo ou para corrigir diferenças. */
export function SaldosDialog({ atuais, aoFechar }: Props) {
  const [form, setForm] = useState({
    caixa: formatarDecimal(atuais.caixa),
    investido: formatarDecimal(atuais.investido),
  })
  const [erros, setErros] = useState<ErrosSaldos>({})

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = validarSaldos(form)
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    if (ajustarSaldos(resultado.saldos)) aoFechar()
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
