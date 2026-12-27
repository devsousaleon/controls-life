import { Box, FormControlLabel, FormGroup, MenuItem, Switch, TextField, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { PermissaoNotificacoes } from '../../../../../compartilhado/design/PermissaoNotificacoes'
import { tentarSalvar } from '../../../../../compartilhado/funcionalidades/tentarSalvar'
import { pontoStore } from '../../../composicao'
import type { PreferenciasAviso as Preferencias } from '../../../dominio/tipos'
import { usePonto } from '../../../funcionalidades/usePonto'

const OPCOES = [
  { id: 'entrada', nome: 'Se eu esquecer a entrada, no horário da minha jornada' },
  { id: 'naHora', nome: 'Na hora de bater o ponto' },
  { id: 'antes', nome: 'Um pouco antes, por notificação' },
] as const

const TEMPOS = [
  { id: 'antecedencia', nome: 'Avisar antes' },
  { id: 'adiar', nome: 'Adiar o aviso por' },
] as const

const MINUTOS = [5, 10, 15, 30]

export function PreferenciasAviso() {
  const { preferencias } = usePonto()
  const mudar = (mudanca: Partial<Preferencias>) =>
    tentarSalvar(() => pontoStore.alterarPreferencias(mudanca))

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Avisos
      </Typography>
      <FormGroup>
        {OPCOES.map(({ id, nome }) => (
          <FormControlLabel
            key={id}
            label={nome}
            control={<Switch checked={preferencias[id]} onChange={(_, ligado) => mudar({ [id]: ligado })} />}
          />
        ))}
      </FormGroup>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 2 }}>
        {TEMPOS.map(({ id, nome }) => (
          <TextField
            key={id}
            select
            size="small"
            label={nome}
            value={preferencias[id]}
            onChange={(e) => mudar({ [id]: Number(e.target.value) })}
            sx={{ minWidth: 170 }}
          >
            {[...new Set([...MINUTOS, preferencias[id]])]
              .sort((a, b) => a - b)
              .map((m) => (
                <MenuItem key={m} value={m}>
                  {m} minutos
                </MenuItem>
              ))}
          </TextField>
        ))}
      </Box>
      <PermissaoNotificacoes />
    </Cartao>
  )
}
