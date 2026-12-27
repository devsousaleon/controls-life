import { Box } from '@mui/material'
import type { DiaDePonto } from '../../dominio/tipos'

/** Trabalho, almoço e pausas do dia em proporção. Os horários já estão nos campos, então é só visual. */
export function LinhaDoDia({ dia }: { dia: DiaDePonto }) {
  const { entrada, almoco, volta, saida, pausas = [] } = dia
  if (entrada === undefined || saida === undefined || saida <= entrada) return null
  const intervalos = pausas.map((p) => [p.inicio, p.fim ?? saida] as const)
  if (almoco !== undefined && volta !== undefined) intervalos.push([almoco, volta])
  const posicao = (minutos: number) => `${((minutos - entrada) / (saida - entrada)) * 100}%`

  return (
    <Box aria-hidden sx={{ position: 'relative', height: 14, borderRadius: '7px', overflow: 'hidden', bgcolor: 'primary.main' }}>
      {intervalos.map(([inicio, fim]) => (
        <Box
          key={inicio}
          sx={{
            position: 'absolute',
            insetBlock: 0,
            left: posicao(inicio),
            width: posicao(entrada + fim - inicio),
            minWidth: 4,
            bgcolor: 'var(--janela)',
            backgroundImage: 'linear-gradient(var(--mui-palette-action-selected), var(--mui-palette-action-selected))',
            borderInline: '2px solid var(--janela)',
          }}
        />
      ))}
    </Box>
  )
}
