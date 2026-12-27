import { useState, type FormEvent } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material'
import { diaValido } from '../../../../compartilhado/funcionalidades/tempo'
import { repete, type Ocorrencia } from '../../dominio/agenda'
import { moverTarefa } from '../../funcionalidades/acoes'

interface Props {
  ocorrencia: Ocorrencia
  /** Dia sugerido. */
  sugestao: string
  aoFechar: () => void
}

export function MoverDialog({ ocorrencia, sugestao, aoFechar }: Props) {
  const [dia, setDia] = useState(sugestao)
  const [erro, setErro] = useState(false)

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!diaValido(dia)) setErro(true)
    else if (dia === ocorrencia.data || moverTarefa(ocorrencia, dia)) aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>Mover {ocorrencia.tarefa.nome}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2 }}>
          <TextField
            autoFocus
            type="date"
            label="Novo dia"
            sx={{ mt: 1 }}
            value={dia}
            error={erro}
            helperText={erro && 'Informe uma data válida.'}
            onChange={(e) => {
              setDia(e.target.value)
              setErro(false)
            }}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {repete(ocorrencia.tarefa) && (
            <Typography variant="body2" color="textSecondary">
              Só esta vez muda de dia. A repetição continua igual.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={aoFechar}>Cancelar</Button>
          <Button type="submit" variant="contained">
            Mover
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
