import { FormControlLabel, FormGroup, Switch, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { PermissaoNotificacoes } from '../../../../../compartilhado/design/PermissaoNotificacoes'
import { tentarSalvar } from '../../../../../compartilhado/funcionalidades/tentarSalvar'
import { pontoStore } from '../../../composicao'
import { ANTECEDENCIA } from '../../../dominio/aviso'
import { usePonto } from '../../../funcionalidades/usePonto'

export function PreferenciasAviso() {
  const { preferencias } = usePonto()

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Avisos
      </Typography>
      <FormGroup>
        <FormControlLabel
          label="Na hora de bater o ponto"
          control={
            <Switch
              checked={preferencias.naHora}
              onChange={(_, naHora) => tentarSalvar(() => pontoStore.alterarPreferencias({ naHora }))}
            />
          }
        />
        <FormControlLabel
          label={`${ANTECEDENCIA} minutos antes, por notificação`}
          control={
            <Switch
              checked={preferencias.antes}
              onChange={(_, antes) => tentarSalvar(() => pontoStore.alterarPreferencias({ antes }))}
            />
          }
        />
      </FormGroup>
      <PermissaoNotificacoes />
    </Cartao>
  )
}
