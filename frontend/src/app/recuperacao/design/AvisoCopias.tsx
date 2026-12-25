import { Alert, Button } from '@mui/material'
import { modulos } from '../../navegacao/modulos'
import { baixarCopia, descartarCopia, useCopias } from '../funcionalidades/copias'

/** Avisa quando os dados de um módulo não puderam ser lidos e oferece a cópia guardada. */
export function AvisoCopias() {
  return useCopias().map((chave) => {
    const nome = modulos.find(({ id }) => id === chave.split(':')[1])?.nome ?? 'um módulo'
    return (
      <Alert
        key={chave}
        severity="error"
        sx={{ mb: 2.5 }}
        action={
          <>
            <Button color="inherit" size="small" onClick={() => baixarCopia(chave)}>
              Baixar cópia
            </Button>
            <Button color="inherit" size="small" onClick={() => descartarCopia(chave)}>
              Descartar
            </Button>
          </>
        }
      >
        Não foi possível ler os dados salvos de {nome}. O app abriu sem eles, mas guardou uma
        cópia. Baixe a cópia antes de descartar.
      </Alert>
    )
  })
}
