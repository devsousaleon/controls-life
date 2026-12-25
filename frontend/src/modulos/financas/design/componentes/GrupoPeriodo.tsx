import type { ComponentType, ReactNode } from 'react'
import { Box, Button, ButtonBase, IconButton, type SvgIconProps, Typography } from '@mui/material'
import {
  IconeAno,
  IconeMes,
  IconePeriodo,
  IconeSetaDireita,
  IconeSetaEsquerda,
} from '../../../../compartilhado/design/icones'
import type { Visao } from '../../dominio/periodo'
import { EFEITO_BOTAO } from '../efeitos'

const VISOES: { id: Visao; nome: string; Icone: ComponentType<SvgIconProps> }[] = [
  { id: 'mensal', nome: 'Mensal', Icone: IconeMes },
  { id: 'anual', nome: 'Anual', Icone: IconeAno },
  { id: 'periodo', nome: 'Período', Icone: IconePeriodo },
]

interface Props {
  visao: Visao
  titulo: string
  aoMudarVisao: (visao: Visao) => void
  aoAnterior: () => void
  /** Sem função, já está no período mais recente. */
  aoProximo?: () => void
  /** Volta para o que a tela mostra ao abrir. Sem função, já está nele. */
  voltar?: { nome: string; aoClicar: () => void }
  /** Dias, meses ou datas, conforme a visão. */
  children: ReactNode
}

/** Reúne tudo que muda o período: a visão, a data e os dias. */
export function GrupoPeriodo({ visao, titulo, aoMudarVisao, aoAnterior, aoProximo, voltar, children }: Props) {
  return (
    <Box
      role="group"
      aria-label="Período"
      sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5, p: 1.5, borderRadius: '18px', bgcolor: 'background.paper' }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        <Box
          role="group"
          aria-label="Ver por"
          sx={{ display: 'flex', gap: 0.5, p: 0.5, borderRadius: '14px', bgcolor: 'background.default' }}
        >
          {VISOES.map(({ id, nome, Icone }) => (
            <ButtonBase
              key={id}
              aria-pressed={id === visao}
              onClick={() => aoMudarVisao(id)}
              sx={{
                ...EFEITO_BOTAO,
                gap: 1,
                px: { xs: 1.25, sm: 1.75 },
                py: 1,
                borderRadius: '11px',
                fontWeight: 600,
                fontFamily: 'inherit',
                fontSize: '0.9375rem',
                color: id === visao ? 'primary.contrastText' : 'text.secondary',
                bgcolor: id === visao ? 'primary.main' : 'transparent',
                '&:hover .icone': { transform: 'scale(1.18)' },
              }}
            >
              <Icone className="icone" fontSize="small" />
              {nome}
            </ButtonBase>
          ))}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <IconButton aria-label="Período anterior" onClick={aoAnterior}>
            <IconeSetaEsquerda />
          </IconButton>
          <Typography
            variant="h2"
            aria-live="polite"
            sx={{ minWidth: { sm: 190 }, textAlign: 'center', fontSize: '1.25rem', fontWeight: 700 }}
          >
            {titulo}
          </Typography>
          <IconButton aria-label="Próximo período" disabled={!aoProximo} onClick={aoProximo}>
            <IconeSetaDireita />
          </IconButton>
        </Box>
        {voltar && (
          <Button sx={{ ml: { md: 'auto' } }} onClick={voltar.aoClicar}>
            {voltar.nome}
          </Button>
        )}
      </Box>
      {children}
    </Box>
  )
}
