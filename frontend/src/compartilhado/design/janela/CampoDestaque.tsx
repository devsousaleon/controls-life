import { useId } from 'react'
import { Box, FormHelperText, InputBase } from '@mui/material'

interface Props {
  /** Aparece no campo vazio e nomeia o campo para leitores de tela. */
  rotulo: string
  valor: string
  erro?: string | null
  autoFocus?: boolean
  /** Para valores em dinheiro: maior e com o símbolo antes. */
  dinheiro?: boolean
  /** Texto menor, para o segundo campo da janela. */
  menor?: boolean
  aoMudar: (valor: string) => void
}

/** O campo mais importante da janela, sem caixa em volta. */
export function CampoDestaque({ rotulo, valor, erro, autoFocus, dinheiro, menor, aoMudar }: Props) {
  const id = useId()
  const tamanho = dinheiro ? '2.375rem' : menor ? '1.125rem' : '1.375rem'
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
        {dinheiro && (
          <Box component="span" aria-hidden sx={{ fontSize: '1.25rem', color: 'text.secondary' }}>
            R$
          </Box>
        )}
        <InputBase
          fullWidth
          autoFocus={autoFocus}
          value={valor}
          placeholder={dinheiro ? '0,00' : rotulo}
          onChange={(e) => aoMudar(e.target.value)}
          slotProps={{
            input: {
              'aria-label': rotulo,
              'aria-invalid': Boolean(erro),
              'aria-describedby': erro ? id : undefined,
              inputMode: dinheiro ? 'decimal' : undefined,
            },
          }}
          sx={{
            fontSize: tamanho,
            fontWeight: menor ? 500 : 600,
            lineHeight: 1.3,
            borderBottom: 2,
            borderColor: erro ? 'error.main' : 'transparent',
            transition: 'border-color 150ms',
            '&.Mui-focused': { borderColor: erro ? 'error.main' : 'primary.main' },
            '& input': { height: 'auto', py: 0.5 },
            '& input::placeholder': { color: 'text.secondary', opacity: 1 },
          }}
        />
      </Box>
      {erro && (
        <FormHelperText id={id} error>
          {erro}
        </FormHelperText>
      )}
    </Box>
  )
}
