import { Box, Button, ButtonBase, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import {
  dataDaChave,
  formatarData,
  semanaDoDia,
} from '../../../../../compartilhado/funcionalidades/tempo'
import { tarefasDoDia } from '../../../dominio/agenda'
import { textoDoProgresso } from '../../../funcionalidades/textos'
import { ItemTarefa } from '../../componentes/ItemTarefa'
import type { PropsDaTela } from '../propsDaTela'

interface Props extends PropsDaTela {
  aoAbrirDia: (data: string) => void
}

export function SemanaTela({ agenda, agora, dia, aoAbrir, aoAbrirDia }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 1.5,
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          sm: 'repeat(2, minmax(0, 1fr))',
          md: 'repeat(4, minmax(0, 1fr))',
        },
      }}
    >
      {semanaDoDia(dia).map((data) => {
        const ocorrencias = tarefasDoDia(agenda, data)
        const hoje = data === agora.dia
        return (
          <Cartao
            key={data}
            sx={{
              p: { xs: 2, sm: 2 },
              outline: hoje ? '2px solid' : 'none',
              outlineColor: 'primary.main',
            }}
          >
            <ButtonBase
              onClick={() => aoAbrirDia(data)}
              sx={{ display: 'block', width: '100%', textAlign: 'left', borderRadius: 1, mb: 1 }}
            >
              <Typography variant="h2" component="span" sx={{ display: 'block' }}>
                {formatarData(dataDaChave(data), { weekday: 'long', day: 'numeric' })}
              </Typography>
              <Typography variant="body2" component="span" color="textSecondary">
                {textoDoProgresso(ocorrencias)}
              </Typography>
            </ButtonBase>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {ocorrencias.map((o) => (
                <ItemTarefa
                  key={o.tarefa.id}
                  compacto
                  ocorrencia={o}
                  agora={agora}
                  aoEditar={(ocorrencia) => aoAbrir({ data, ocorrencia })}
                />
              ))}
            </Box>
            <Button size="small" sx={{ ml: -0.5 }} onClick={() => aoAbrir({ data })}>
              Adicionar
            </Button>
          </Cartao>
        )
      })}
    </Box>
  )
}
