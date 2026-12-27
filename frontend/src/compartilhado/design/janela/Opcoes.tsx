import type { ReactNode } from 'react'
import { Box } from '@mui/material'
import { Etiqueta } from './Etiqueta'

interface Opcao<T> {
  valor: T
  nome: string
  cor?: string
  icone?: ReactNode
}

interface Props<T> {
  rotulo: string
  opcoes: Opcao<T>[]
  /** Um valor, ou vários quando dá para marcar mais de um. */
  valor: T | T[]
  aoEscolher: (valor: T) => void
}

/** Escolha entre poucas opções, todas à vista. */
export function Opcoes<T extends string | number | null>({ rotulo, opcoes, valor, aoEscolher }: Props<T>) {
  const marcada = (opcao: T) => (Array.isArray(valor) ? valor.includes(opcao) : valor === opcao)
  return (
    <Box role="group" aria-label={rotulo} sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
      {opcoes.map(({ valor: opcao, nome, cor, icone }) => (
        <Etiqueta
          key={String(opcao)}
          icone={icone}
          marcada={marcada(opcao)}
          cor={cor}
          aria-pressed={marcada(opcao)}
          onClick={() => aoEscolher(opcao)}
        >
          {nome}
        </Etiqueta>
      ))}
    </Box>
  )
}
