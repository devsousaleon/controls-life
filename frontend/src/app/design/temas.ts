import { createTheme } from '@mui/material/styles'
import type { PaginaId } from '../navegacao/paginas'

/** Tema do MUI com a cor de destaque de cada módulo, em claro e escuro. */
function criarTema(claro: string, escuro: string) {
  return createTheme({
    cssVariables: { colorSchemeSelector: 'data' },
    colorSchemes: {
      light: {
        palette: {
          primary: { main: claro },
          warning: { main: '#955800' },
          background: { default: '#f3f5f4', paper: '#ffffff' },
          text: { primary: '#1c2422', secondary: '#56625e' },
          divider: '#cdd5d2',
        },
      },
      dark: {
        palette: {
          primary: { main: escuro, contrastText: '#141918' },
          background: { default: '#141918', paper: '#1d2422' },
          text: { primary: '#edf1ef', secondary: '#a3b0ab' },
          divider: '#36413d',
        },
      },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif",
      button: { textTransform: 'none', fontWeight: 600 },
      h1: {
        fontSize: 'clamp(1.5rem, 1.3rem + 1vw, 1.9rem)',
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacing: '-0.02em',
      },
      h2: { fontSize: '1.0625rem', fontWeight: 600 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true } },
    },
  })
}

export const temas: Record<PaginaId, ReturnType<typeof criarTema>> = {
  inicio: criarTema('#0f6b7a', '#69c3d1'),
  financas: criarTema('#17714b', '#57c795'),
  rotina: criarTema('#3a55b4', '#93a9f5'),
  ponto: criarTema('#a2431c', '#f0976f'),
}
