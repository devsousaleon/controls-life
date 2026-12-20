import { Box, Button, LinearProgress, Typography } from '@mui/material'
import type { Agora } from '../../../../compartilhado/funcionalidades/useAgora'
import { progresso, type Ocorrencia } from '../../dominio/agenda'
import { ItemTarefa } from './ItemTarefa'

interface Props {
  ocorrencias: Ocorrencia[]
  agora: Agora
  aoEditar: (ocorrencia: Ocorrencia) => void
  aoAdicionar: () => void
}

/** Tarefas de um dia, com a barra de progresso. Usada na tela Dia e no pop-up do calendário. */
export function ListaTarefas({ ocorrencias, agora, aoEditar, aoAdicionar }: Props) {
  const { total, concluidas } = progresso(ocorrencias)

  return (
    <>
      {total > 0 && (
        <LinearProgress
          variant="determinate"
          aria-label="Tarefas concluídas"
          value={(concluidas / total) * 100}
          sx={{ height: 8, borderRadius: 4, my: 1.5 }}
        />
      )}
      {ocorrencias.length > 0 ? (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {ocorrencias.map((o) => (
            <ItemTarefa key={o.tarefa.id} ocorrencia={o} agora={agora} aoEditar={aoEditar} />
          ))}
        </Box>
      ) : (
        <Typography color="textSecondary" sx={{ py: 3 }}>
          Nenhuma tarefa neste dia.
        </Typography>
      )}
      <Button onClick={aoAdicionar} sx={{ mt: 1, ml: -1 }}>
        Adicionar tarefa neste dia
      </Button>
    </>
  )
}
