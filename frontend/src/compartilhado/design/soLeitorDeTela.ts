/** Esconde da tela um texto que só os leitores de tela precisam. */
export const soLeitorDeTela = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
} as const
