import { Box, ButtonBase, Typography } from '@mui/material'
import { Cartao } from '../../../../compartilhado/design/Cartao'
import { dataDaChave } from '../../../../compartilhado/funcionalidades/tempo'
import type { TarefaEncontrada } from '../../dominio/agenda'
import { DIAS_SEMANA, horarioDaTarefa } from '../../funcionalidades/textos'

interface Props {
  encontradas: TarefaEncontrada[]
  hoje: string
  aoAbrirDia: (data: string) => void
}

function detalhe({ tarefa, data }: TarefaEncontrada, hoje: string): string {
  const dia = dataDaChave(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })
  const repeticao = DIAS_SEMANA.filter((d) => tarefa.diasSemana.includes(d.dia)).map((d) => d.curto)
  return [`${data < hoje ? 'Última vez' : 'Próxima vez'}: ${dia}`, horarioDaTarefa(tarefa), repeticao.join(', ')]
    .filter(Boolean)
    .join(' · ')
}

/** Tarefas encontradas pela busca. Clicar abre o dia mais próximo de cada uma. */
export function ResultadosBusca({ encontradas, hoje, aoAbrirDia }: Props) {
  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        {encontradas.length === 1 ? '1 tarefa encontrada' : `${encontradas.length} tarefas encontradas`}
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {encontradas.map((encontrada) => (
          <Box component="li" key={encontrada.tarefa.id} sx={{ borderTop: 1, borderColor: 'divider' }}>
            <ButtonBase
              onClick={() => aoAbrirDia(encontrada.data)}
              sx={{
                display: 'block',
                width: '100%',
                px: 0.5,
                py: 1.25,
                borderRadius: 1,
                textAlign: 'left',
                '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
              }}
            >
              <Typography component="span" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                {encontrada.tarefa.nome}
              </Typography>
              <Typography component="span" variant="body2" color="textSecondary">
                {detalhe(encontrada, hoje)}
              </Typography>
            </ButtonBase>
          </Box>
        ))}
      </Box>
    </Cartao>
  )
}
