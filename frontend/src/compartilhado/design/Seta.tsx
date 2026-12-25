import { SvgIcon } from '@mui/material'

const CAMINHOS = { esquerda: 'M14.5 6 8.5 12l6 6', direita: 'M9.5 6l6 6-6 6', baixo: 'M7 10l5 5 5-5' }

export function Seta({ para }: { para: keyof typeof CAMINHOS }) {
  return (
    <SvgIcon aria-hidden="true">
      <path
        d={CAMINHOS[para]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </SvgIcon>
  )
}
