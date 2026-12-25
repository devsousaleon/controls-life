import { Button, Snackbar } from '@mui/material'
import { fecharRetorno, useRetorno } from '../funcionalidades/retorno'
import { tentarSalvar } from '../funcionalidades/tentarSalvar'

/** Mostra o resultado da última ação, com a opção de desfazer. */
export function RetornoSnackbar() {
  const retorno = useRetorno()

  return (
    <Snackbar
      key={retorno?.id}
      open={retorno !== null}
      message={retorno?.mensagem}
      autoHideDuration={7000}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      // No celular sobe para o topo, para não cobrir os avisos.
      sx={{ top: { xs: 8, sm: 'auto' }, bottom: { xs: 'auto', sm: 24 } }}
      onClose={(_, motivo) => motivo !== 'clickaway' && fecharRetorno()}
      action={
        retorno?.desfazer && (
          <Button
            color="inherit"
            size="small"
            onClick={() => {
              if (tentarSalvar(() => retorno.desfazer?.())) fecharRetorno()
            }}
          >
            Desfazer
          </Button>
        )
      }
    />
  )
}
