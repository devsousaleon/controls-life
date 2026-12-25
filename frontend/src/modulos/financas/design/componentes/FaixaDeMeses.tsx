import { Box, ButtonBase } from '@mui/material'
import { dataDaChave } from '../../../../compartilhado/funcionalidades/tempo'

interface Props {
  ano: string
  mesAtual: string
  /** null mostra o ano inteiro. */
  escolhido: string | null
  aoEscolher: (mes: string | null) => void
}

/** Os meses do ano. Clicar em um mostra só ele; clicar de novo volta para o ano inteiro. */
export function FaixaDeMeses({ ano, mesAtual, escolhido, aoEscolher }: Props) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(4, 1fr)', md: 'repeat(12, 1fr)' }, gap: 0.5 }}>
      {Array.from({ length: 12 }, (_, i) => {
        const mes = `${ano}-${String(i + 1).padStart(2, '0')}`
        const data = dataDaChave(`${mes}-01`)
        return (
          <ButtonBase
            key={mes}
            aria-label={data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            aria-pressed={mes === escolhido}
            disabled={mes > mesAtual}
            onClick={() => aoEscolher(mes === escolhido ? null : mes)}
            sx={{
              py: 1.25,
              borderRadius: '10px',
              border: '1.5px solid',
              borderColor: mes === mesAtual ? 'primary.main' : 'transparent',
              fontFamily: 'inherit',
              fontSize: '0.9375rem',
              fontWeight: 600,
              transition: 'background-color 160ms, transform 160ms',
              color: mes === escolhido ? 'primary.contrastText' : 'text.primary',
              bgcolor: mes === escolhido ? 'primary.main' : 'transparent',
              '&:hover, &:focus-visible': { bgcolor: mes === escolhido ? 'primary.main' : 'action.hover', transform: 'translateY(-2px)' },
              '&:disabled': { opacity: 0.35 },
            }}
          >
            {data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
          </ButtonBase>
        )
      })}
    </Box>
  )
}
