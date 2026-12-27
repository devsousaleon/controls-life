import { useState } from 'react'
import { Box, ButtonBase, Menu, MenuItem, Typography } from '@mui/material'
import { soLeitorDeTela } from '../../compartilhado/design/soLeitorDeTela'
import { IconeSetaBaixo } from '../../compartilhado/design/icones'
import { modulos, type Modulo } from '../navegacao/modulos'

/** Os módulos entram um depois do outro. */
const CASCATA = {
  '@keyframes cascata': {
    from: { opacity: 0, transform: 'translateY(-18px) scale(0.94)' },
  },
  animation: 'cascata 320ms cubic-bezier(0.2, 0.9, 0.3, 1.25) backwards',
} as const

function Logo({ modulo, ativo }: { modulo: Modulo; ativo: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'grid',
        placeItems: 'center',
        flex: 'none',
        width: 38,
        height: 38,
        borderRadius: '11px',
        color: ativo ? 'primary.contrastText' : 'primary.main',
        bgcolor: ativo ? 'primary.main' : 'color-mix(in srgb, var(--mui-palette-primary-main) 16%, transparent)',
      }}
    >
      <modulo.Icone />
    </Box>
  )
}

/** O hook é sempre o mesmo para um módulo, e a `key` recria o componente quando o módulo muda. */
function Contador({ usePendentes }: { usePendentes: () => number }) {
  const total = usePendentes()
  if (total === 0) return null
  return (
    <Box
      component="span"
      sx={{ flex: 'none', px: 1, borderRadius: '10px', fontSize: '0.8125rem', fontWeight: 600, bgcolor: 'primary.main', color: 'primary.contrastText' }}
    >
      {total}
      <Box component="span" sx={soLeitorDeTela}>
        {total === 1 ? ' pendente hoje' : ' pendentes hoje'}
      </Box>
    </Box>
  )
}

/** Mostra o módulo aberto e troca para outro. */
export function ComboModulos({ ativo }: { ativo: Modulo }) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null)
  const aberto = ancora !== null

  return (
    <>
      <ButtonBase
        aria-haspopup="menu"
        aria-expanded={aberto}
        onClick={(e) => setAncora(e.currentTarget)}
        sx={{
          gap: 1.25,
          minWidth: 190,
          p: 0.75,
          pr: 1.25,
          border: 1,
          borderColor: aberto ? 'primary.main' : 'divider',
          borderRadius: '14px',
          transition: 'border-color 160ms, background-color 160ms',
          '&:hover, &:focus-visible': { borderColor: 'primary.main', bgcolor: 'action.hover' },
        }}
      >
        <Logo modulo={ativo} ativo />
        <Box component="span" sx={soLeitorDeTela}>
          Trocar de módulo. Aberto:{' '}
        </Box>
        <Typography component="span" sx={{ flex: 1, textAlign: 'left', fontWeight: 650, fontSize: '1.0625rem' }}>
          {ativo.nome}
        </Typography>
        {ativo.usePendentes && <Contador key={ativo.id} usePendentes={ativo.usePendentes} />}
        <IconeSetaBaixo sx={{ transition: 'transform 160ms', transform: aberto ? 'rotate(180deg)' : 'none' }} />
      </ButtonBase>
      <Menu
        open={aberto}
        anchorEl={ancora}
        onClose={() => setAncora(null)}
        slotProps={{
          paper: { sx: { mt: 1, width: 330, maxWidth: 'calc(100% - 32px)', borderRadius: '16px' } },
          list: { 'aria-label': 'Módulos', sx: { p: 1, display: 'grid', gap: 0.5 } },
        }}
      >
        {modulos.map((modulo, ordem) => (
          <MenuItem
            key={modulo.id}
            component="a"
            href={`#/${modulo.id}`}
            selected={modulo.id === ativo.id}
            aria-current={modulo.id === ativo.id ? 'page' : undefined}
            onClick={() => setAncora(null)}
            sx={{ ...CASCATA, animationDelay: `${80 + ordem * 130}ms`, gap: 1.5, borderRadius: '11px', py: 1, whiteSpace: 'normal' }}
          >
            <Logo modulo={modulo} ativo={modulo.id === ativo.id} />
            <Box component="span" sx={{ flex: 1 }}>
              <Typography component="span" sx={{ display: 'block', fontWeight: 600 }}>
                {modulo.nome}
              </Typography>
              <Typography component="span" variant="body2" color="textSecondary">
                {modulo.descricao}
              </Typography>
            </Box>
            {modulo.usePendentes && <Contador usePendentes={modulo.usePendentes} />}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
