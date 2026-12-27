import { Fragment, useId, type ReactNode } from 'react'
import { Box, FormHelperText } from '@mui/material'
import { Etiqueta } from './Etiqueta'

export interface ItemEtiqueta {
  id: string
  icone: ReactNode
  texto: string
  marcada?: boolean
  cor?: string
  erro?: string
  /** O ajuste que abre abaixo das etiquetas. */
  painel?: ReactNode
  /** Sem painel, a etiqueta só liga e desliga. */
  aoAlternar?: () => void
}

interface Props {
  itens: ItemEtiqueta[]
  /** Id da etiqueta aberta. */
  aberta: string | null
  aoAbrir: (id: string | null) => void
}

/** Ajustes da janela em etiquetas. Só um fica aberto por vez. */
export function Etiquetas({ itens, aberta, aoAbrir }: Props) {
  const base = useId()
  const atual = itens.find((item) => item.id === aberta && item.painel)
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {itens.map(({ id, icone, texto, marcada, cor, erro, painel, aoAlternar }) => {
          const expandida = painel ? id === atual?.id : undefined
          return (
            <Etiqueta
              key={id}
              icone={icone}
              marcada={marcada}
              cor={cor}
              erro={Boolean(erro)}
              aria-expanded={expandida}
              aria-controls={expandida ? `${base}-painel` : undefined}
              aria-pressed={painel ? undefined : marcada}
              onClick={painel ? () => aoAbrir(expandida ? null : id) : aoAlternar}
            >
              {texto}
            </Etiqueta>
          )
        })}
      </Box>
      {itens.map(
        ({ id, erro }) =>
          erro && (
            <FormHelperText key={id} error role="alert" sx={{ m: 0 }}>
              {erro}
            </FormHelperText>
          ),
      )}
      {atual && (
        <Box
          id={`${base}-painel`}
          role="group"
          aria-label={atual.texto}
          sx={{
            p: 1.5,
            borderRadius: '16px',
            bgcolor: 'action.hover',
            animation: 'abrir-painel 160ms ease-out',
            '@keyframes abrir-painel': { from: { opacity: 0, transform: 'translateY(-6px)' } },
          }}
        >
          <Fragment key={atual.id}>{atual.painel}</Fragment>
        </Box>
      )}
    </Box>
  )
}
