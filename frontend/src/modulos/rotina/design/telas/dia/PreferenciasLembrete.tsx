import { FormControlLabel, FormGroup, Switch, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { PermissaoNotificacoes } from '../../../../../compartilhado/design/PermissaoNotificacoes'
import { formatarHorario } from '../../../../../compartilhado/funcionalidades/tempo'
import { tentarSalvar } from '../../../../../compartilhado/funcionalidades/tentarSalvar'
import { rotinaStore } from '../../../composicao'
import { ANTECEDENCIA, HORA_RESUMO } from '../../../dominio/lembretes'
import { useRotina } from '../../../funcionalidades/useRotina'

const OPCOES = [
  { id: 'naHora', nome: 'Na hora de começar' },
  { id: 'antes', nome: `${ANTECEDENCIA} minutos antes, por notificação` },
  { id: 'resumo', nome: `Resumo da manhã às ${formatarHorario(HORA_RESUMO)}, por notificação` },
] as const

export function PreferenciasLembrete() {
  const { preferencias } = useRotina()

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Lembretes
      </Typography>
      <FormGroup>
        {OPCOES.map(({ id, nome }) => (
          <FormControlLabel
            key={id}
            label={nome}
            control={
              <Switch
                checked={preferencias[id]}
                onChange={(_, ligado) =>
                  tentarSalvar(() => rotinaStore.alterarPreferencias({ [id]: ligado }))
                }
              />
            }
          />
        ))}
      </FormGroup>
      <PermissaoNotificacoes />
    </Cartao>
  )
}
