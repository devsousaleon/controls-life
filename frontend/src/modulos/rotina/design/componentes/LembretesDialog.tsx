import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Switch,
  TextField,
} from '@mui/material'
import { useState } from 'react'
import { PermissaoNotificacoes } from '../../../../compartilhado/design/PermissaoNotificacoes'
import { SegundoPlano } from '../../../../compartilhado/design/SegundoPlano'
import { formatarHorario, lerHorario } from '../../../../compartilhado/funcionalidades/tempo'
import { tentarSalvar } from '../../../../compartilhado/funcionalidades/tentarSalvar'
import { rotinaStore } from '../../composicao'
import type { PreferenciasLembrete } from '../../dominio/tipos'
import { useRotina } from '../../funcionalidades/useRotina'

const MINUTOS = [5, 10, 15, 30, 60]

const alterar = (mudanca: Partial<PreferenciasLembrete>) =>
  tentarSalvar(() => rotinaStore.alterarPreferencias(mudanca))

function CampoMinutos({ nome, valor, aoMudar }: { nome: string; valor: number; aoMudar: (v: number) => void }) {
  // Um valor vindo de um backup pode não estar entre as opções.
  const opcoes = [...new Set([...MINUTOS, valor])].sort((a, b) => a - b)
  return (
    <TextField select size="small" label={nome} value={valor} onChange={(e) => aoMudar(Number(e.target.value))}>
      {opcoes.map((minutos) => (
        <MenuItem key={minutos} value={minutos}>
          {minutos} minutos
        </MenuItem>
      ))}
    </TextField>
  )
}

/** Quando e como a rotina avisa. Cada mudança vale na hora. */
export function LembretesDialog({ aoFechar }: { aoFechar: () => void }) {
  const { preferencias } = useRotina()
  const { antecedencia, adiar, horaResumo } = preferencias
  const [horario, setHorario] = useState(formatarHorario(horaResumo))

  const opcao = (id: 'naHora' | 'antes' | 'resumo', nome: string) => (
    <FormControlLabel
      label={nome}
      control={<Switch checked={preferencias[id]} onChange={(_, ligado) => alterar({ [id]: ligado })} />}
    />
  )

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <DialogTitle>Lembretes</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'grid', gap: 1.5 }}>
          {opcao('naHora', 'Na hora de começar')}
          {preferencias.naHora && (
            <CampoMinutos nome="Ao adiar, avisar de novo em" valor={adiar} aoMudar={(v) => alterar({ adiar: v })} />
          )}
          {opcao('antes', 'Antes de começar, por notificação')}
          {preferencias.antes && (
            <CampoMinutos nome="Antecedência" valor={antecedencia} aoMudar={(v) => alterar({ antecedencia: v })} />
          )}
          {opcao('resumo', 'Resumo do dia, por notificação')}
          {preferencias.resumo && (
            <TextField
              type="time"
              size="small"
              label="Horário do resumo"
              value={horario}
              onChange={(e) => {
                setHorario(e.target.value)
                const minutos = lerHorario(e.target.value)
                if (minutos !== null) alterar({ horaResumo: minutos })
              }}
              onBlur={() => setHorario(formatarHorario(horaResumo))}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          )}
          <SegundoPlano />
        </Box>
        <PermissaoNotificacoes />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={aoFechar}>Fechar</Button>
      </DialogActions>
    </Dialog>
  )
}
