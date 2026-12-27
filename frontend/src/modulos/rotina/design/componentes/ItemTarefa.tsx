import { Box, ButtonBase, Checkbox, FormControlLabel, Typography } from '@mui/material'
import type { Agora } from '../../../../compartilhado/funcionalidades/useAgora'
import { momentoDa, type Ocorrencia } from '../../dominio/agenda'
import { alternarConclusao, alternarSubtarefa } from '../../funcionalidades/acoes'
import { horarioDaTarefa, MOMENTOS } from '../../funcionalidades/textos'
import { useRotina } from '../../funcionalidades/useRotina'
import { MarcaCategoria } from './MarcaCategoria'
import { MenuTarefa } from './MenuTarefa'

interface Props {
  ocorrencia: Ocorrencia
  agora: Agora
  compacto?: boolean
  aoEditar: (ocorrencia: Ocorrencia) => void
}

/** Uma tarefa do dia: concluir, ver a situação, responder pelo menu e abrir para editar. */
export function ItemTarefa({ ocorrencia, agora, compacto = false, aoEditar }: Props) {
  const { tarefa, situacao, feitas } = ocorrencia
  const categoria = useRotina().categorias.find((c) => c.id === tarefa.categoriaId)
  const momento = momentoDa(ocorrencia, agora)
  const encerrada = situacao === 'concluida' || situacao === 'pulada'
  const emFoco = momento === 'agora' || momento === 'iniciada'
  const atrasada = momento === 'atrasada' || momento === 'nao-feita'
  const { subtarefas, notas } = tarefa
  const prontas = subtarefas.filter((s) => feitas.includes(s.id)).length
  const detalhes = [
    horarioDaTarefa(tarefa),
    subtarefas.length > 0 && `${prontas} de ${subtarefas.length} subtarefas`,
  ].filter(Boolean)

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
    <Box component="li" sx={{ borderTop: 1, borderColor: 'divider', py: 0.5 }}>
      <Box sx={{ display: 'flex', alignItems: compacto ? 'flex-start' : 'center' }}>
        <Checkbox
          checked={situacao === 'concluida'}
          size={compacto ? 'small' : 'medium'}
          sx={{ ml: -1 }}
          slotProps={{ input: { 'aria-label': `Concluir ${tarefa.nome}` } }}
          onChange={() => alternarConclusao(ocorrencia)}
        />
        <ButtonBase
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
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                overflowWrap: 'anywhere',
                lineHeight: 1.35,
                fontSize: compacto ? '0.875rem' : undefined,
                color: encerrada ? 'text.secondary' : 'text.primary',
                textDecoration: encerrada ? 'line-through' : 'none',
              }}
            >
              {categoria && <MarcaCategoria categoria={categoria} />}
              <Box component="span" sx={{ minWidth: 0 }}>
                {tarefa.nome}
              </Box>
            </Typography>
            <Typography component="span" variant="body2" color="textSecondary" sx={{ display: 'block' }}>
              {detalhes.join(' · ')}
            </Typography>
            {!compacto && notas && (
              <Typography
                component="span"
                variant="body2"
                color="textSecondary"
                sx={{
                  display: '-webkit-box',
                  WebkitBoxOrient: 'vertical',
                  WebkitLineClamp: 2,
                  overflow: 'hidden',
                  overflowWrap: 'anywhere',
                }}
              >
                {notas}
              </Typography>
            )}
            {compacto && momento !== 'a-fazer' && momento !== 'concluida' && rotulo}
          </Box>
          {!compacto && rotulo}
        </ButtonBase>
        <MenuTarefa ocorrencia={ocorrencia} hoje={agora.dia} aoEditar={aoEditar} />
      </Box>
      {!compacto && !encerrada && subtarefas.length > 0 && (
        <Box component="ul" aria-label={`Subtarefas de ${tarefa.nome}`} sx={{ listStyle: 'none', m: 0, pl: 5, pb: 0.5 }}>
          {subtarefas.map(({ id, nome }) => (
            <li key={id}>
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    sx={{ py: 0.5 }}
                    checked={feitas.includes(id)}
                    onChange={() => alternarSubtarefa(ocorrencia, id)}
                  />
                }
                label={nome}
                slotProps={{ typography: { variant: 'body2', sx: { overflowWrap: 'anywhere' } } }}
              />
            </li>
          ))}
        </Box>
      )}
    </Box>
  )
}
