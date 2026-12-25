/** Efeito comum dos botões de período e de ação: sobem ao passar o mouse e afundam ao clicar. */
export const EFEITO_BOTAO = {
  transition: 'transform 160ms, box-shadow 160ms, background-color 160ms, color 160ms, border-color 160ms',
  '& .icone': { transition: 'transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)' },
  '&:hover:not(:disabled), &:focus-visible': {
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 16px color-mix(in srgb, var(--mui-palette-primary-main) 28%, transparent)',
  },
  '&:active:not(:disabled)': { transform: 'translateY(0) scale(0.97)', boxShadow: 'none' },
} as const
