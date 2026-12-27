import { Box } from '@mui/material'
import { dataDaChave } from '../../../../compartilhado/funcionalidades/tempo'
import type { DiaConstancia } from '../../dominio/constancia'

interface Props {
  dia: DiaConstancia
  hoje: string
  apagado?: boolean
}

/** Um dia do mapa: quanto mais forte a cor, maior a parte concluída. */
export function DiaDoMapa({ dia: { data, total, concluidas }, hoje, apagado = false }: Props) {
  const futuro = data > hoje
  const parte = total > 0 && !futuro ? concluidas / total : 0
  const nome = dataDaChave(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
  const resultado = total === 0 ? 'nenhuma tarefa' : `${concluidas} de ${total} concluídas`

  return (
    <Box
      component="span"
      role="img"
      aria-label={futuro ? nome : `${nome}: ${resultado}`}
      title={futuro ? nome : `${nome}: ${resultado}`}
      sx={{
        display: 'grid',
        placeItems: 'center',
        height: 36,
        width: '100%',
        borderRadius: '8px',
        border: 1,
        borderStyle: total === 0 || futuro ? 'dashed' : 'solid',
        borderColor: data === hoje ? 'primary.main' : 'divider',
        fontSize: '0.875rem',
        opacity: apagado ? 0.45 : 1,
        color: parte > 0.6 ? 'primary.contrastText' : 'text.primary',
        // Entre 60% e 100% a cor já é forte o bastante para o texto claro.
        bgcolor:
          parte === 0
            ? 'transparent'
            : `color-mix(in srgb, var(--mui-palette-primary-main) ${parte > 0.6 ? 70 + parte * 30 : 12 + parte * 40}%, var(--mui-palette-background-paper))`,
      }}
    >
      {Number(data.slice(8))}
    </Box>
  )
}
