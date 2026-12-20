import { useState } from 'react'
import { IconButton, ListItemIcon, Menu, MenuItem, SvgIcon, Tooltip } from '@mui/material'
import { cores, definirCor, useCorDestaque } from './cores'

/** Bolinha com a cor no tema em uso (claro ou escuro). */
function Amostra({ claro, escuro }: { claro: string; escuro: string }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: 18,
        height: 18,
        borderRadius: '50%',
        background: `light-dark(${claro}, ${escuro})`,
        boxShadow: 'inset 0 0 0 1px var(--mui-palette-divider)',
      }}
    />
  )
}

/** Escolhe a cor de destaque do sistema. */
export function BotaoCor() {
  const ativa = useCorDestaque()
  const [ancora, setAncora] = useState<HTMLElement | null>(null)

  return (
    <>
      <Tooltip title="Cor do sistema">
        <IconButton
          aria-label="Cor do sistema"
          aria-haspopup="menu"
          aria-expanded={ancora ? true : undefined}
          onClick={(e) => setAncora(e.currentTarget)}
        >
          <SvgIcon>
            <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 21a9 9 0 1 1 9-9c0 2.5-2 3.5-3.5 3.5H15a2 2 0 0 0-1.4 3.4A1.25 1.25 0 0 1 12 21z" />
            </g>
            <circle cx="7.5" cy="11" r="1.4" />
            <circle cx="10.5" cy="7" r="1.4" />
            <circle cx="15" cy="7.5" r="1.4" />
          </SvgIcon>
        </IconButton>
      </Tooltip>
      <Menu anchorEl={ancora} open={Boolean(ancora)} onClose={() => setAncora(null)}>
        {cores.map((cor) => (
          <MenuItem
            key={cor.id}
            role="menuitemradio"
            aria-checked={cor.id === ativa}
            selected={cor.id === ativa}
            onClick={() => {
              definirCor(cor.id)
              setAncora(null)
            }}
          >
            <ListItemIcon>
              <Amostra claro={cor.claro} escuro={cor.escuro} />
            </ListItemIcon>
            {cor.nome}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
