import { useEffect, useState, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import type { Programa } from '../../../compartilhado/infraestrutura/programa'

interface Props {
  local: Programa['local']
  aoFechar: () => void
}

/** Escolhe a pasta em que o programa guarda os dados. */
export function ConfiguracoesDialog({ local, aoFechar }: Props) {
  const [atual, setAtual] = useState<Awaited<ReturnType<Props['local']['obter']>> | null>(null)
  const [pasta, setPasta] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [reiniciando, setReiniciando] = useState(false)

  const mostrarErro = (falha: unknown) =>
    setErro(falha instanceof Error ? falha.message : 'Não foi possível concluir.')

  useEffect(() => {
    local.obter().then((dados) => {
      setAtual(dados)
      setPasta(dados.escolhida)
    }, mostrarErro)
  }, [local])

  async function escolher() {
    try {
      const escolhida = await local.escolher()
      if (!escolhida) return
      setPasta(escolhida)
      setErro(null)
    } catch (falha) {
      mostrarErro(falha)
    }
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setReiniciando(true)
    try {
      const { mudou } = await local.mudar(pasta)
      if (!mudou) aoFechar()
    } catch (falha) {
      mostrarErro(falha)
      setReiniciando(false)
    }
  }

  return (
    <Dialog open onClose={reiniciando ? undefined : aoFechar} fullWidth maxWidth="sm">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>Configurações</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2 }}>
          <Typography variant="h2">Local para salvar os dados</Typography>
          {erro && <Alert severity="error">{erro}</Alert>}
          {atual && (
            <Box>
              <Typography variant="body2" color="textSecondary">
                Hoje os dados estão em
              </Typography>
              <Typography sx={{ overflowWrap: 'anywhere' }}>{atual.pasta}</Typography>
              <Button size="small" sx={{ ml: -0.5 }} onClick={() => local.abrirPasta().catch(mostrarErro)}>
                Abrir pasta
              </Button>
            </Box>
          )}
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
            <TextField
              fullWidth
              label="Salvar em"
              placeholder={atual?.padrao}
              value={pasta}
              disabled={!atual || reiniciando}
              onChange={(e) => {
                setPasta(e.target.value)
                setErro(null)
              }}
              helperText="Deixe em branco para usar a pasta padrão."
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Button
              variant="outlined"
              disabled={!atual || reiniciando}
              onClick={escolher}
              sx={{ flex: 'none', height: 56 }}
            >
              Escolher pasta
            </Button>
          </Box>
          <Typography color="textSecondary">
            O programa cria a pasta ControlsLife no local escolhido, leva todos os dados para ela e
            reinicia. Finanças, Rotina e Ponto têm um arquivo cada.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button disabled={reiniciando} onClick={aoFechar}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={!atual || reiniciando}>
            {reiniciando ? 'Reiniciando…' : 'Gravar e reiniciar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
