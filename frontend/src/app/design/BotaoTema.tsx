import { IconButton, SvgIcon, Tooltip, useColorScheme } from '@mui/material'

/** Alterna entre claro e escuro. Até a primeira escolha, vale o tema do sistema. */
export function BotaoTema() {
  const { mode, systemMode, setMode } = useColorScheme()
  const escuro = (mode === 'system' ? systemMode : mode) === 'dark'
  const acao = escuro ? 'Usar tema claro' : 'Usar tema escuro'

  return (
    <Tooltip title={acao}>
      <IconButton aria-label={acao} onClick={() => setMode(escuro ? 'light' : 'dark')}>
        <SvgIcon>
          {escuro ? (
            <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </g>
          ) : (
            <path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.4 5.4 0 1 1-7.54-7.54C12.92 3.04 12.46 3 12 3z" />
          )}
        </SvgIcon>
      </IconButton>
    </Tooltip>
  )
}
