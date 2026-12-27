import { Box, ButtonBase, Typography } from '@mui/material'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import type { Agora } from '../../../../../compartilhado/funcionalidades/useAgora'
import { momentoDa, progresso, type Ocorrencia } from '../../../dominio/agenda'
import { CORES, textoDoProgresso } from '../../../funcionalidades/textos'
import { useRotina } from '../../../funcionalidades/useRotina'

const MAXIMO_VISIVEL = 3

interface Props {
  data: string
  agora: Agora
  foraDoMes: boolean
  ocorrencias: Ocorrencia[]
  aoAbrir: (elemento: HTMLElement) => void
}

function Etiqueta({ ocorrencia, agora }: { ocorrencia: Ocorrencia; agora: Agora }) {
  const momento = momentoDa(ocorrencia, agora)
  const emFoco = momento === 'agora' || momento === 'iniciada'
  const categoria = useRotina().categorias.find((c) => c.id === ocorrencia.tarefa.categoriaId)
  const cor = categoria ? CORES[categoria.cor].valor : 'var(--mui-palette-primary-main)'
  const encerrada = momento === 'concluida' || momento === 'pulada'
  return (
    <Typography
      component="span"
      noWrap
      sx={{
        display: 'block',
        width: '100%',
        px: 1,
        py: 0.25,
        borderRadius: '6px',
        fontSize: '0.8125rem',
        color: emFoco ? 'primary.contrastText' : encerrada ? 'text.secondary' : 'text.primary',
        borderLeft: categoria ? `4px solid ${cor}` : 0,
        bgcolor: emFoco
          ? 'primary.main'
          : `color-mix(in srgb, ${cor} 18%, transparent)`,
        textDecoration: encerrada ? 'line-through' : 'none',
      }}
    >
      {ocorrencia.tarefa.nome}
    </Typography>
  )
}

export function CelulaDia({ data, agora, foraDoMes, ocorrencias, aoAbrir }: Props) {
  const hoje = data === agora.dia
  const { total, concluidas } = progresso(ocorrencias)
  // Com muitas tarefas, a última linha vira o contador das que não couberam.
  const visiveis = ocorrencias.slice(
    0,
    ocorrencias.length > MAXIMO_VISIVEL ? MAXIMO_VISIVEL - 1 : MAXIMO_VISIVEL,
  )
  const restantes = ocorrencias.length - visiveis.length
  const nome = dataDaChave(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })

  return (
    <ButtonBase
      aria-label={`${nome}: ${textoDoProgresso(ocorrencias).toLowerCase()}`}
      aria-current={hoje ? 'date' : undefined}
      onClick={(evento) => aoAbrir(evento.currentTarget)}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        gap: 0.5,
        minHeight: { xs: 64, sm: 124 },
        p: 1,
        borderRadius: 1,
        textAlign: 'left',
        bgcolor: foraDoMes
          ? 'color-mix(in srgb, var(--mui-palette-background-paper) 65%, transparent)'
          : 'background.paper',
        color: foraDoMes ? 'text.secondary' : 'text.primary',
        outline: hoje ? '2px solid' : 'none',
        outlineColor: 'primary.main',
        // Por cima da cor da célula, para o fundo animado não aparecer através dela.
        '&:hover': {
          backgroundImage:
            'linear-gradient(var(--mui-palette-action-hover), var(--mui-palette-action-hover))',
        },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'text.primary' },
      }}
    >
      <Box component="span" sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Typography component="span" sx={{ fontWeight: 600 }}>
          {Number(data.slice(8))}
        </Typography>
        {total > 0 && (
          <Typography component="span" variant="body2" color="textSecondary">
            {concluidas}/{total}
          </Typography>
        )}
      </Box>
      <Box component="span" sx={{ display: { xs: 'none', sm: 'grid' }, gap: 0.5, minWidth: 0 }}>
        {visiveis.map((o) => (
          <Etiqueta key={o.tarefa.id} ocorrencia={o} agora={agora} />
        ))}
        {restantes > 0 && (
          <Typography component="span" variant="body2" color="textSecondary" sx={{ pl: 1 }}>
            Mais {restantes}
          </Typography>
        )}
      </Box>
    </ButtonBase>
  )
}
