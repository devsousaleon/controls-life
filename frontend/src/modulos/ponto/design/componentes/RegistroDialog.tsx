import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material'
import { formatarHorario } from '../../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../../compartilhado/funcionalidades/useAgora'
import { ETAPAS, type DiaDePonto, type Etapa } from '../../dominio/tipos'
import { salvarDia } from '../../funcionalidades/acoes'
import { NOMES } from '../../funcionalidades/textos'
import { usePonto } from '../../funcionalidades/usePonto'
import { validarDia, type ErrosDia } from '../../validacao/validarDia'

function preencher(dia: DiaDePonto = {}): Record<Etapa, string> {
  const texto = (etapa: Etapa) => {
    const minutos = dia[etapa]
    return minutos === undefined ? '' : formatarHorario(minutos)
  }
  return {
    entrada: texto('entrada'),
    almoco: texto('almoco'),
    volta: texto('volta'),
    saida: texto('saida'),
  }
}

interface Props {
  dataInicial: string
  /** Permite escolher o dia, para lançar um registro esquecido. */
  escolherData?: boolean
  aoFechar: () => void
}

/** Formulário para informar ou corrigir os horários de um dia. */
export function RegistroDialog({ dataInicial, escolherData = false, aoFechar }: Props) {
  const { dias } = usePonto()
  const agora = useAgora()
  const [data, setData] = useState(dataInicial)
  const [horarios, setHorarios] = useState(() => preencher(dias[dataInicial]))
  const [erros, setErros] = useState<ErrosDia>({})

  function mudarData(nova: string) {
    setData(nova)
    setHorarios(preencher(dias[nova]))
    setErros({})
  }

  function mudarHorario(etapa: Etapa, valor: string) {
    setHorarios((atuais) => ({ ...atuais, [etapa]: valor }))
    setErros({})
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = validarDia({ data, horarios }, agora)
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    salvarDia(data, resultado.dia)
    aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>{dias[data] ? 'Corrigir horários' : 'Informar horários'}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            type="date"
            label="Dia"
            margin="dense"
            value={data}
            disabled={!escolherData}
            error={Boolean(erros.data)}
            helperText={erros.data}
            onChange={(e) => mudarData(e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: agora.dia } }}
          />
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mt: 2 }}>
            {ETAPAS.map((etapa) => (
              <TextField
                key={etapa}
                type="time"
                label={NOMES[etapa]}
                value={horarios[etapa]}
                error={Boolean(erros[etapa])}
                helperText={erros[etapa]}
                onChange={(e) => mudarHorario(etapa, e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          {dias[data] && (
            <Button
              color="error"
              sx={{ mr: 'auto' }}
              onClick={() => {
                salvarDia(data, null)
                aoFechar()
              }}
            >
              Excluir
            </Button>
          )}
          <Button onClick={aoFechar}>Cancelar</Button>
          <Button type="submit" variant="contained">
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
