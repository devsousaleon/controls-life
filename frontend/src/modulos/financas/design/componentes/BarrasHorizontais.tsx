import { Box, ButtonBase, Typography } from '@mui/material'
import { formatarReais } from '../../dominio/dinheiro'

export interface Barra {
  nome: string
  valor: number
  cor: string
  /** Linha curta abaixo do valor, como a comparação com a média. */
  detalhe?: { texto: string; cor: string }
}

interface Props {
  barras: Barra[]
  /** Quando informado, cada linha vira um botão. */
  aoEscolher?: (nome: string) => void
  selecionada?: string | null
}

/** Comparação de valores em barras, com o número ao lado de cada uma. */
export function BarrasHorizontais({ barras, aoEscolher, selecionada = null }: Props) {
  const maior = Math.max(1, ...barras.map((b) => b.valor))

  return (
    <Box
      component="ul"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto minmax(40px, 1fr) auto',
        columnGap: 1.5,
        rowGap: aoEscolher ? 0.5 : 1.5,
        alignItems: 'center',
        listStyle: 'none',
        m: 0,
        p: 0,
      }}
    >
      {barras.map(({ nome, valor, cor, detalhe }) => {
        const apagada = selecionada !== null && selecionada !== nome
        const conteudo = (
          <>
            <Typography component="span" sx={{ textAlign: 'left' }}>
              {nome}
            </Typography>
            <Box
              component="span"
              sx={{
                height: 14,
                width: `${(Math.max(0, valor) / maior) * 100}%`,
                bgcolor: cor,
                borderRadius: '0 4px 4px 0',
                opacity: apagada ? 0.35 : 1,
              }}
            />
            <Box component="span" sx={{ textAlign: 'right' }}>
              <Typography
                component="span"
                sx={{ display: 'block', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
              >
                {formatarReais(valor)}
              </Typography>
              {detalhe && (
                <Typography component="span" variant="body2" sx={{ display: 'block', color: detalhe.cor }}>
                  {detalhe.texto}
                </Typography>
              )}
            </Box>
          </>
        )
        if (!aoEscolher) {
          return (
            <Box component="li" key={nome} sx={{ display: 'contents' }}>
              {conteudo}
            </Box>
          )
        }
        return (
          <Box component="li" key={nome} sx={{ display: 'grid', gridColumn: '1 / -1', gridTemplateColumns: 'subgrid' }}>
            <ButtonBase
              aria-pressed={selecionada === nome}
              aria-label={`${nome}, ${formatarReais(valor)}${detalhe ? `, ${detalhe.texto}` : ''}. Mostrar os lançamentos`}
              onClick={() => aoEscolher(nome)}
              sx={{
                display: 'grid',
                gridColumn: '1 / -1',
                gridTemplateColumns: 'subgrid',
                alignItems: 'center',
                columnGap: 1.5,
                px: 0.75,
                mx: -0.75,
                py: 0.75,
                borderRadius: 1,
                bgcolor: selecionada === nome ? 'action.selected' : 'transparent',
                '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
              }}
            >
              {conteudo}
            </ButtonBase>
          </Box>
        )
      })}
    </Box>
  )
}
