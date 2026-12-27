import type { FormEvent, ReactNode } from 'react'
import { Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Typography, type Breakpoint } from '@mui/material'
import { IconeFechar } from '../icones'

interface Props {
  titulo: string
  children: ReactNode
  aoFechar: () => void
  /** Com ela, o conteúdo é um formulário e Enter envia. */
  aoEnviar?: () => void
  /** Texto do botão que envia. Sem ele, o botão não aparece. */
  acao?: string
  acaoDesabilitada?: boolean
  aoExcluir?: () => void
  /** Outros botões, no começo do rodapé. */
  extras?: ReactNode
  /** Texto curto no rodapé, como um resumo do que será salvo. */
  nota?: ReactNode
  largura?: Breakpoint
}

/** Janela do sistema: título discreto, conteúdo que rola e um botão principal no rodapé. */
export function Janela(props: Props) {
  const { titulo, children, aoFechar, aoEnviar, acao, acaoDesabilitada, aoExcluir, extras, nota, largura = 'xs' } = props

  const conteudo = (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: { xs: 2, sm: 3 }, pr: { xs: 1, sm: 1.5 }, pt: 1.5, pb: 1 }}>
        <DialogTitle sx={{ flex: 1, minWidth: 0, p: 0, fontSize: '0.9375rem', fontWeight: 600, color: 'text.secondary', overflowWrap: 'anywhere' }}>
          {titulo}
        </DialogTitle>
        <IconButton aria-label="Fechar" onClick={aoFechar}>
          <IconeFechar fontSize="small" />
        </IconButton>
      </Box>
      <DialogContent
        sx={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          alignContent: 'start',
          gap: 2,
          px: { xs: 2, sm: 3 },
          pt: '4px !important',
          pb: acao ? 1 : 3,
        }}
      >
        {children}
      </DialogContent>
      {(acao || extras || aoExcluir) && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, px: { xs: 2, sm: 3 }, pt: 1.5, pb: 2.5 }}>
          {aoExcluir && (
            <Button color="error" sx={{ ml: -1 }} onClick={aoExcluir}>
              Excluir
            </Button>
          )}
          {extras}
          <Typography variant="body2" color="textSecondary" sx={{ flex: '1 1 6rem', minWidth: 0 }}>
            {nota}
          </Typography>
          {acao && (
            <Button type="submit" variant="contained" disabled={acaoDesabilitada} sx={{ px: 2.5, py: 1 }}>
              {acao}
            </Button>
          )}
        </Box>
      )}
    </>
  )

  return (
    <Dialog
      open
      onClose={aoFechar}
      fullWidth
      maxWidth={largura}
      slotProps={{ paper: { sx: { mx: { xs: 1, sm: 4 }, width: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 64px)' } } } }}
    >
      {aoEnviar ? (
        // Sem caixa própria, para só o conteúdo rolar e os botões ficarem à vista.
        <form
          noValidate
          style={{ display: 'contents' }}
          onSubmit={(evento: FormEvent) => {
            evento.preventDefault()
            aoEnviar()
          }}
        >
          {conteudo}
        </form>
      ) : (
        conteudo
      )}
    </Dialog>
  )
}
