import { Box, LinearProgress, Typography } from '@mui/material'
import { formatarDuracao } from '../../../../../compartilhado/funcionalidades/tempo'

/** Quanto da meta já foi trabalhado e quanto falta ou passou. */
export function ProgressoDoDia({ total, meta }: { total: number; meta: number }) {
  if (meta === 0) return null
  const porcentagem = Math.floor((total / meta) * 100)
  const extra = total - meta

  return (
    <Box sx={{ width: '100%' }}>
      <LinearProgress
        variant="determinate"
        aria-label="Progresso da meta do dia"
        value={Math.min(100, porcentagem)}
        sx={{ height: 10, borderRadius: 5 }}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1, mt: 1 }}>
        <Typography variant="body2" color="textSecondary">
          {porcentagem}% da meta de {formatarDuracao(meta)}
        </Typography>
        <Typography
          variant="body2"
          sx={extra > 0 ? { color: 'primary.main', fontWeight: 700 } : { color: 'text.secondary' }}
        >
          {extra > 0
            ? `${formatarDuracao(extra)} de hora extra`
            : extra === 0
              ? 'Meta cumprida'
              : `Faltam ${formatarDuracao(-extra)}`}
        </Typography>
      </Box>
    </Box>
  )
}
