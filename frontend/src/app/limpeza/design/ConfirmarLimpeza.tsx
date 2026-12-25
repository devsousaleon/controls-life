import { useState } from 'react'
import { Alert, Box, Button, Typography } from '@mui/material'
import { modulos } from '../../navegacao/modulos'
import { apagarTodosOsDados } from '../funcionalidades/acoes'

interface Props {
  aoCancelar: () => void
  /** Chamado depois de apagar. */
  aoApagar: () => void
}

/** Confirma antes de apagar os dados de todos os módulos. */
export function ConfirmarLimpeza({ aoCancelar, aoApagar }: Props) {
  const [erro, setErro] = useState<string | null>(null)

  function apagar() {
    const falha = apagarTodosOsDados()
    if (falha) setErro(falha)
    else aoApagar()
  }

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {erro && <Alert severity="error">{erro}</Alert>}
      <Typography>Apagar todos estes dados deste computador?</Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {modulos.map(({ id, nome, dados }) => (
          <li key={id}>
            {nome}: {dados.descrever(dados.obter())}
          </li>
        ))}
      </Box>
      <Typography variant="body2" color="textSecondary">
        Logo depois ainda dá para desfazer. Fora isso, só um backup salvo antes traz os dados de volta.
      </Typography>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
        <Button autoFocus onClick={aoCancelar}>
          Cancelar
        </Button>
        <Button variant="contained" color="error" onClick={apagar}>
          Apagar tudo
        </Button>
      </Box>
    </Box>
  )
}
