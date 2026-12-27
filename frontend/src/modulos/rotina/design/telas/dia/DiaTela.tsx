import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { ficaramParaTras, tarefasDoDia, type Ocorrencia } from '../../../dominio/agenda'
import {
  MODOS_DO_DIA,
  useModoDoDia,
  type ModoDoDia,
} from '../../../funcionalidades/preferenciasDeTela'
import { ItemTarefa } from '../../componentes/ItemTarefa'
import { ListaTarefas } from '../../componentes/ListaTarefas'
import type { PropsDaTela } from '../propsDaTela'
import { AtrasadasCartao } from './AtrasadasCartao'
import { ConstanciaCartao } from './ConstanciaCartao'
import { LinhaDoTempo } from './LinhaDoTempo'
import { RotinasCartao } from './RotinasCartao'

interface Props extends PropsDaTela {
  aoVerConstancia: () => void
}

export function DiaTela({ agenda, agora, dia, aoAbrir, aoVerConstancia }: Props) {
  const [modo, setModo] = useModoDoDia()
  const ocorrencias = tarefasDoDia(agenda, dia)
  const semHorario = ocorrencias.filter((o) => o.tarefa.inicio === null)
  const editar = (ocorrencia: Ocorrencia) => aoAbrir({ data: dia, ocorrencia })
  const adicionar = () => aoAbrir({ data: dia })

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2.5,
        alignItems: 'start',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.4fr) minmax(0, 1fr)' },
      }}
    >
      <Box sx={{ display: 'grid', gap: 2.5, minWidth: 0 }}>
        {dia === agora.dia && (
          <AtrasadasCartao ocorrencias={ficaramParaTras(agenda, agora.dia)} hoje={agora.dia} />
        )}
        <Cartao>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            <Typography variant="h2" sx={{ mr: 'auto' }}>
              Tarefas do dia
            </Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              color="primary"
              value={modo}
              aria-label="Como mostrar o dia"
              onChange={(_, novo: ModoDoDia | null) => novo && setModo(novo)}
            >
              {MODOS_DO_DIA.map(({ id, nome }) => (
                <ToggleButton key={id} value={id} sx={{ px: 1.5, py: 0.25 }}>
                  {nome}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>
          {modo === 'lista' ? (
            <ListaTarefas
              ocorrencias={ocorrencias}
              agora={agora}
              aoEditar={editar}
              aoAdicionar={adicionar}
            />
          ) : (
            <>
              {semHorario.length > 0 && (
                <Box component="ul" aria-label="Sem horário" sx={{ listStyle: 'none', m: 0, mt: 1.5, p: 0 }}>
                  {semHorario.map((o) => (
                    <ItemTarefa key={o.tarefa.id} ocorrencia={o} agora={agora} aoEditar={editar} />
                  ))}
                </Box>
              )}
              <LinhaDoTempo ocorrencias={ocorrencias} dia={dia} agora={agora} aoEditar={editar} />
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                Arraste uma tarefa com o mouse para mudar o horário. Se ela se repete, muda só neste dia.
              </Typography>
            </>
          )}
        </Cartao>
      </Box>
      <Box sx={{ display: 'grid', gap: 2.5, minWidth: 0 }}>
        <RotinasCartao hoje={agora.dia} aoAbrir={aoAbrir} />
        <ConstanciaCartao agenda={agenda} hoje={agora.dia} aoVerTudo={aoVerConstancia} />
      </Box>
    </Box>
  )
}
