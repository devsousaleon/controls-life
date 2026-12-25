import { Box, ButtonBase, Typography } from '@mui/material'
import { IconePaleta } from '../../compartilhado/design/icones'
import { BotaoSubmenu } from './BotaoSubmenu'
import { CORES_DO_SISTEMA, escolherCor, useCor } from './cor'

/** Troca a cor de destaque de todo o sistema. */
export function BotaoCor() {
  const atual = useCor()

  return (
    <BotaoSubmenu nome="Cor do sistema" icone={<IconePaleta />}>
      {() => (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {CORES_DO_SISTEMA.map(({ id, nome, claro, escuro }) => (
            <ButtonBase
              key={id}
              aria-pressed={id === atual}
              onClick={() => escolherCor(id)}
              sx={{
                display: 'grid',
                justifyItems: 'center',
                gap: 0.5,
                width: 68,
                py: 1,
                borderRadius: '10px',
                bgcolor: id === atual ? 'action.selected' : undefined,
                '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
                '&:hover .amostra': { transform: 'scale(1.12)' },
              }}
            >
              <Box
                component="span"
                className="amostra"
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  bgcolor: `light-dark(${claro}, ${escuro})`,
                  outline: id === atual ? '2px solid' : 'none',
                  outlineColor: 'text.primary',
                  outlineOffset: 2,
                  transition: 'transform 160ms',
                }}
              />
              <Typography component="span" variant="body2">
                {nome}
              </Typography>
            </ButtonBase>
          ))}
        </Box>
      )}
    </BotaoSubmenu>
  )
}
