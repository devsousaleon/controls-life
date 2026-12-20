import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { tarefasDoDia } from '../../../dominio/agenda'
import { ListaTarefas } from '../../componentes/ListaTarefas'
import type { PropsDaTela } from '../propsDaTela'
import { PreferenciasLembrete } from './PreferenciasLembrete'
import { RotinasProntas } from './RotinasProntas'

export function DiaTela({ agenda, agora, dia, aoAbrir }: PropsDaTela) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2.5,
        alignItems: 'start',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '1.2fr 1fr' },
      }}
    >
      <Cartao>
        <Typography variant="h2">Tarefas do dia</Typography>
        <ListaTarefas
          ocorrencias={tarefasDoDia(agenda, dia)}
          agora={agora}
          aoEditar={(ocorrencia) => aoAbrir({ data: dia, ocorrencia })}
          aoAdicionar={() => aoAbrir({ data: dia })}
        />
      </Cartao>
      <Box sx={{ display: 'grid', gap: 2.5 }}>
        <PreferenciasLembrete />
        <RotinasProntas hoje={agora.dia} />
      </Box>
    </Box>
  )
}
