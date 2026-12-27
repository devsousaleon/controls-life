import { createTheme, type Theme } from '@mui/material/styles'
import { CORES_DO_SISTEMA, type CorId } from './cor'

/** Fundo do que abre por cima da tela: o do sistema com um toque da cor escolhida. */
const tingido = (papel: number) =>
  `color-mix(in oklab, var(--mui-palette-background-paper) ${papel}%, var(--mui-palette-primary-main))`

const sobreposto = (raio: number) => ({ theme }: { theme: Theme }) => ({
  borderRadius: raio,
  backgroundImage: 'none',
  '--janela': tingido(97),
  backgroundColor: 'var(--janela)',
  border: '1px solid color-mix(in oklab, var(--mui-palette-divider) 80%, var(--mui-palette-primary-main))',
  ...theme.applyStyles('dark', { '--janela': tingido(89) }),
})

/** Tema do MUI com a cor de destaque escolhida, em claro e escuro. */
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
      MuiDialog: { styleOverrides: { paper: sobreposto(20) } },
      MuiPopover: { styleOverrides: { paper: sobreposto(14) } },
      // Alguns seletores ficam direto sobre o fundo animado.
      MuiToggleButtonGroup: {
        styleOverrides: { root: { backgroundColor: 'var(--mui-palette-background-paper)' } },
      },
    },
  })
}

export const temas = Object.fromEntries(
  CORES_DO_SISTEMA.map(({ id, claro, escuro }) => [id, criarTema(claro, escuro)]),
) as Record<CorId, ReturnType<typeof criarTema>>
