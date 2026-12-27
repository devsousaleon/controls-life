import { useState, type ReactNode } from 'react'
import { Box, FormControlLabel, Switch, Typography } from '@mui/material'
import { CampoHorario } from '../../../../compartilhado/design/janela/CampoHorario'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { Opcoes } from '../../../../compartilhado/design/janela/Opcoes'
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
    <Box sx={{ display: 'grid', gap: 0.75, pb: 1 }}>
      <Typography variant="body2" color="textSecondary">
        {nome}
      </Typography>
      <Opcoes
        rotulo={nome}
        opcoes={opcoes.map((minutos) => ({ valor: minutos, nome: `${minutos} min` }))}
        valor={valor}
        aoEscolher={aoMudar}
      />
    </Box>
  )
}

/** Quando e como a rotina avisa. Cada mudança vale na hora. */
export function LembretesDialog({ aoFechar }: { aoFechar: () => void }) {
  const { preferencias } = useRotina()
  const { antecedencia, adiar, horaResumo } = preferencias
  const [horario, setHorario] = useState(formatarHorario(horaResumo))

  /** Uma opção em bloco, com o ajuste dela logo abaixo quando está ligada. */
  const opcao = (id: 'naHora' | 'antes' | 'resumo', nome: string, ajuste: ReactNode) => (
    <Box sx={{ borderRadius: '12px', bgcolor: 'action.hover', px: 1.5, py: 0.5 }}>
      <FormControlLabel
        label={nome}
        control={<Switch checked={preferencias[id]} onChange={(_, ligado) => alterar({ [id]: ligado })} />}
      />
      {preferencias[id] && ajuste}
    </Box>
  )

  return (
    <Janela titulo="Lembretes" aoFechar={aoFechar}>
      <Box sx={{ display: 'grid', gap: 1 }}>
        {opcao(
          'naHora',
          'Na hora de começar',
          <CampoMinutos nome="Ao adiar, avisar de novo em" valor={adiar} aoMudar={(v) => alterar({ adiar: v })} />,
        )}
        {opcao(
          'antes',
          'Antes de começar, por notificação',
          <CampoMinutos nome="Antecedência" valor={antecedencia} aoMudar={(v) => alterar({ antecedencia: v })} />,
        )}
        {opcao(
          'resumo',
          'Resumo do dia, por notificação',
          <Box sx={{ width: 130, pb: 1 }}>
            <CampoHorario
              rotulo="Horário"
              nome="Horário do resumo"
              valor={horario}
              erro={lerHorario(horario) === null}
              aoMudar={(novo) => {
                setHorario(novo)
                const minutos = lerHorario(novo)
                if (minutos !== null) alterar({ horaResumo: minutos })
              }}
            />
          </Box>,
        )}
      </Box>
      <SegundoPlano />
      <div>
        <PermissaoNotificacoes />
      </div>
    </Janela>
  )
}
