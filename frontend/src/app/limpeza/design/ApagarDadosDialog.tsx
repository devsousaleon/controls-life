import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material'
import { modulos } from '../../navegacao/modulos'
import { apagarTodosOsDados } from '../funcionalidades/acoes'

/** Confirma antes de apagar os dados de todos os módulos. */
export function ApagarDadosDialog({ aoFechar }: { aoFechar: () => void }) {
  const [erro, setErro] = useState<string | null>(null)

  function apagar() {
    const falha = apagarTodosOsDados()
    if (falha) setErro(falha)
    else aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <DialogTitle>Apagar todos os dados?</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        {erro && <Alert severity="error">{erro}</Alert>}
        <Typography>Estes dados serão apagados da pasta de dados:</Typography>
        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
          {modulos.map(({ id, nome, dados }) => (
            <li key={id}>
              {nome}: {dados.descrever(dados.obter())}
            </li>
          ))}
        </Box>
        <Typography color="textSecondary">
          Logo depois ainda dá para desfazer. Fora isso, só um backup salvo antes traz os dados de volta.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={aoFechar}>Cancelar</Button>
        <Button variant="contained" color="error" onClick={apagar}>
          Apagar tudo
        </Button>
      </DialogActions>
    </Dialog>
  )
}
