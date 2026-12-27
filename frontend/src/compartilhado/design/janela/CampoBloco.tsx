import { useId, type ComponentProps } from 'react'
import { Box, FormHelperText, InputBase } from '@mui/material'

interface Props {
  rotulo: string
  /** Nome completo para leitores de tela, quando o rótulo é curto. */
  nome?: string
  /** Esconde o rótulo em uma tabela que já tem títulos. */
  semRotulo?: boolean
  valor: string
  /** Só `true` marca o campo; um texto também explica o erro. */
  erro?: string | boolean
  ajuda?: string
  entrada?: Omit<ComponentProps<typeof InputBase>, 'value' | 'sx' | 'slotProps' | 'error'> & {
    inputMode?: 'text' | 'numeric' | 'decimal'
    maxLength?: number
  }
}

/** Campo em um bloco preenchido, com o rótulo em cima. */
export function CampoBloco({ rotulo, nome = rotulo, semRotulo, valor, erro, ajuda, entrada = {} }: Props) {
  const id = useId()
  const texto = typeof erro === 'string' && erro ? erro : ajuda
  const { inputMode, maxLength, ...resto } = entrada
  return (
    <Box sx={{ minWidth: 0 }}>
      <Box
        component="label"
        sx={{
          display: 'block',
          px: semRotulo ? 1 : 1.5,
          py: semRotulo ? 0.5 : 0.75,
          borderRadius: '12px',
          border: 1,
          borderColor: erro ? 'error.main' : 'transparent',
          bgcolor: 'action.hover',
          cursor: 'text',
          transition: 'border-color 150ms',
          '&:hover': { bgcolor: 'action.selected' },
          '&:focus-within': { borderColor: erro ? 'error.main' : 'primary.main' },
        }}
      >
        {!semRotulo && (
          <Box component="span" sx={{ display: 'block', fontSize: '0.8125rem', color: 'text.secondary' }}>
            {rotulo}
          </Box>
        )}
        <InputBase
          fullWidth
          {...resto}
          value={valor}
          slotProps={{
            input: {
              'aria-label': nome,
              'aria-invalid': Boolean(erro),
              'aria-describedby': texto ? id : undefined,
              inputMode,
              maxLength,
            },
          }}
          sx={{ fontSize: semRotulo ? '0.9375rem' : '1.0625rem', fontWeight: 500, '& input': { py: 0.25, fontVariantNumeric: 'tabular-nums' } }}
        />
      </Box>
      {texto && (
        <FormHelperText id={id} error={Boolean(erro)} sx={{ mx: 0.5 }}>
          {texto}
        </FormHelperText>
      )}
    </Box>
  )
}
