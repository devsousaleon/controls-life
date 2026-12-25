import { Box, ButtonBase, Typography } from '@mui/material'
import { useReais } from '../../funcionalidades/useReais'

export interface Barra {
  nome: string
  valor: number
  cor: string
  /** Com ação, a barra vira um botão. */
  aoClicar?: () => void
  ativa?: boolean
}

const LINHA = {
  display: 'grid',
  gridTemplateColumns: 'subgrid',
  gridColumn: '1 / -1',
  alignItems: 'center',
  px: 1,
  py: 0.75,
  borderRadius: '10px',
  textAlign: 'left',
} as const

/** Comparação de valores em barras, com o número ao lado de cada uma. */
export function BarrasHorizontais({ barras }: { barras: Barra[] }) {
  const reais = useReais()
  const maior = Math.max(1, ...barras.map((b) => b.valor))

  return (
    <Box
      component="ul"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto minmax(40px, 1fr) auto',
        columnGap: 1.5,
        rowGap: 0.25,
        listStyle: 'none',
        m: 0,
        mx: -1,
        p: 0,
      }}
    >
      {barras.map(({ nome, valor, cor, aoClicar, ativa = false }) => {
        const conteudo = (
          <>
            <Typography component="span" sx={{ fontWeight: ativa ? 700 : 400 }}>
              {nome}
            </Typography>
            <Box
              component="span"
              sx={{
                height: 14,
                width: `${(Math.max(0, valor) / maior) * 100}%`,
                bgcolor: cor,
                borderRadius: '0 4px 4px 0',
              }}
            />
            <Typography
              component="span"
              sx={{ fontWeight: 600, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
            >
              {reais(valor)}
            </Typography>
          </>
        )
        return (
          <Box component="li" key={nome} sx={{ display: 'contents' }}>
            {aoClicar ? (
              <ButtonBase
                aria-pressed={ativa}
                onClick={aoClicar}
                sx={{
                  ...LINHA,
                  bgcolor: ativa ? 'action.selected' : 'transparent',
                  outline: ativa ? '1.5px solid' : 'none',
                  outlineColor: 'primary.main',
                  transition: 'background-color 160ms, transform 160ms',
                  '&:hover, &:focus-visible': { bgcolor: 'action.hover', transform: 'translateX(3px)' },
                }}
              >
                {conteudo}
              </ButtonBase>
            ) : (
              <Box component="span" sx={LINHA}>
                {conteudo}
              </Box>
            )}
          </Box>
        )
      })}
    </Box>
  )
}
