import type { ComponentProps, ReactNode } from 'react'
import { ButtonBase } from '@mui/material'

interface Props extends Omit<ComponentProps<typeof ButtonBase>, 'children' | 'color'> {
  icone?: ReactNode
  children: ReactNode
  /** Preenchida com a cor do sistema, ou com `cor`. */
  marcada?: boolean
  cor?: string
  erro?: boolean
}

/** Botão arredondado que mostra uma escolha. */
export function Etiqueta({ icone, children, marcada = false, cor, erro = false, ...resto }: Props) {
  const tom = cor ?? 'var(--mui-palette-primary-main)'
  return (
    <ButtonBase
      {...resto}
      sx={{
        gap: 0.75,
        minHeight: 34,
        maxWidth: '100%',
        px: 1.5,
        py: 0.5,
        borderRadius: '18px',
        border: 1,
        borderColor: erro ? 'error.main' : 'transparent',
        fontFamily: 'inherit',
        fontSize: '0.875rem',
        fontWeight: marcada ? 600 : 400,
        textAlign: 'left',
        overflowWrap: 'anywhere',
        color: erro ? 'error.main' : marcada ? `color-mix(in oklab, ${tom} 55%, var(--mui-palette-text-primary))` : 'text.primary',
        bgcolor: marcada ? `color-mix(in oklab, ${tom} 24%, transparent)` : 'action.hover',
        transition: 'background-color 150ms, border-color 150ms',
        '&:hover': { bgcolor: marcada ? `color-mix(in oklab, ${tom} 34%, transparent)` : 'action.selected' },
        '&.Mui-focusVisible, &[aria-expanded="true"]': { borderColor: erro ? 'error.main' : tom },
        '& .MuiSvgIcon-root': { fontSize: '1.125rem', flex: 'none' },
      }}
    >
      {icone}
      {children}
    </ButtonBase>
  )
}
