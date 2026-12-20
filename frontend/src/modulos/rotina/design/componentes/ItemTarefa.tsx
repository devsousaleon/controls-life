import { Box, ButtonBase, Checkbox, Typography } from '@mui/material'
import type { Agora } from '../../../../compartilhado/funcionalidades/useAgora'
import { momentoDa, type Ocorrencia } from '../../dominio/agenda'
import { alternarConclusao } from '../../funcionalidades/acoes'
import { horarioDaTarefa, MOMENTOS } from '../../funcionalidades/textos'

interface Props {
  ocorrencia: Ocorrencia
  agora: Agora
  compacto?: boolean
  aoEditar: (ocorrencia: Ocorrencia) => void
}

/** Uma tarefa do dia: marcar como concluída, ver a situação e abrir para editar. */
export function ItemTarefa({ ocorrencia, agora, compacto = false, aoEditar }: Props) {
  const { tarefa, situacao } = ocorrencia
  const momento = momentoDa(ocorrencia, agora)
  const encerrada = situacao === 'concluida' || situacao === 'pulada'
  const emFoco = momento === 'agora' || momento === 'iniciada'
  const atrasada = momento === 'atrasada' || momento === 'nao-feita'

  const rotulo = (
    <Typography
      component="span"
      variant="body2"
      sx={{
        flex: 'none',
        fontWeight: emFoco ? 600 : 400,
        color: emFoco ? 'primary.main' : atrasada ? 'warning.main' : 'text.secondary',
      }}
    >
      {MOMENTOS[momento]}
    </Typography>
  )

  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        alignItems: compacto ? 'flex-start' : 'center',
        borderTop: 1,
        borderColor: 'divider',
        py: 0.5,
      }}
    >
      <Checkbox
        checked={situacao === 'concluida'}
        size={compacto ? 'small' : 'medium'}
        sx={{ ml: -1 }}
        slotProps={{ input: { 'aria-label': `Concluir ${tarefa.nome}` } }}
        onChange={() => alternarConclusao(ocorrencia)}
      />
      <ButtonBase
        aria-label={`Editar ${tarefa.nome}`}
        onClick={() => aoEditar(ocorrencia)}
        sx={{
          flex: 1,
          minWidth: 0,
          justifyContent: 'space-between',
          gap: 1,
          p: 0.75,
          borderRadius: 1,
          textAlign: 'left',
          '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
        }}
      >
        <Box component="span" sx={{ minWidth: 0 }}>
          <Typography
            component="span"
            sx={{
              display: 'block',
              overflowWrap: 'anywhere',
              lineHeight: 1.35,
              fontSize: compacto ? '0.875rem' : undefined,
              color: encerrada ? 'text.secondary' : 'text.primary',
              textDecoration: encerrada ? 'line-through' : 'none',
            }}
          >
            {tarefa.nome}
          </Typography>
          <Typography component="span" variant="body2" color="textSecondary" sx={{ display: 'block' }}>
            {horarioDaTarefa(tarefa)}
          </Typography>
          {compacto && momento !== 'a-fazer' && momento !== 'concluida' && rotulo}
        </Box>
        {!compacto && rotulo}
      </ButtonBase>
    </Box>
  )
}
