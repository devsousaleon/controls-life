import { useState } from 'react'
import { Box, Button, ButtonBase, Switch, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { ligada, tarefasDaRotina } from '../../../dominio/rotinas'
import { alternarRotina } from '../../../funcionalidades/acoes'
import { useRotina } from '../../../funcionalidades/useRotina'
import type { AberturaTarefa } from '../../componentes/TarefaDialog'
import { RotinaDialog } from '../../componentes/RotinaDialog'

interface Props {
  hoje: string
  aoAbrir: (abertura: AberturaTarefa) => void
}

/** Conjuntos de tarefas, cada um com a sua chave de ligar e desligar. */
export function RotinasCartao({ hoje, aoAbrir }: Props) {
  // Usa todos os dados: o filtro de categoria não deve esconder tarefas da rotina.
  const dados = useRotina()
  const [aberta, setAberta] = useState<{ id: string | null } | null>(null)
  const rotinas = dados.rotinas.filter((r) => !r.removida)

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Minhas rotinas
      </Typography>
      {rotinas.length === 0 && (
        <Typography color="textSecondary">
          Junte tarefas em uma rotina, como Treino ou Férias, para ligar e desligar todas de uma vez.
        </Typography>
      )}
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {rotinas.map((rotina) => {
          const total = tarefasDaRotina(dados, rotina.id, hoje).length
          const tarefas = total === 1 ? '1 tarefa' : `${total} tarefas`
          return (
            <Box
              component="li"
              key={rotina.id}
              sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.75, borderTop: 1, borderColor: 'divider' }}
            >
              <ButtonBase
                onClick={() => setAberta({ id: rotina.id })}
                sx={{
                  flex: 1,
                  minWidth: 0,
                  display: 'block',
                  p: 0.75,
                  ml: -0.75,
                  borderRadius: 1,
                  textAlign: 'left',
                  '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
                }}
              >
                <Typography component="span" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                  {rotina.nome}
                </Typography>
                <Typography component="span" variant="body2" color="textSecondary">
                  {ligada(rotina) ? tarefas : `Desligada, ${tarefas}`}
                </Typography>
              </ButtonBase>
              <Switch
                checked={ligada(rotina)}
                slotProps={{ input: { 'aria-label': `Rotina ${rotina.nome}` } }}
                onChange={() => alternarRotina(rotina, hoje)}
              />
            </Box>
          )
        })}
      </Box>
      <Button onClick={() => setAberta({ id: null })} sx={{ mt: 1, ml: -1 }}>
        Criar rotina
      </Button>
      {aberta && (
        <RotinaDialog
          id={aberta.id}
          hoje={hoje}
          aoCriar={(id) => setAberta({ id })}
          aoAbrirTarefa={aoAbrir}
          aoFechar={() => setAberta(null)}
        />
      )}
    </Cartao>
  )
}
