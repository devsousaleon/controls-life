import { useState } from 'react'
import { Box, Button, IconButton, Typography } from '@mui/material'
import { dataDaChave } from '../funcionalidades/tempo'
import { Seta } from './Seta'

interface Props {
  /** Mês escolhido, "AAAA-MM". */
  mes: string
  /** Último mês que pode ser escolhido. */
  maximo?: string
  /** Meses com registro. Os outros aparecem apagados, mas continuam clicáveis. */
  comRegistro?: ReadonlySet<string>
  aoEscolher: (mes: string) => void
}

/** Os 12 meses de um ano, com setas para trocar de ano. */
export function GradeMeses({ mes, maximo, comRegistro, aoEscolher }: Props) {
  const [ano, setAno] = useState(Number(mes.slice(0, 4)))

  return (
    <Box sx={{ width: 272 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <IconButton aria-label="Ano anterior" onClick={() => setAno(ano - 1)}>
          <Seta para="esquerda" />
        </IconButton>
        <Typography aria-live="polite" sx={{ fontWeight: 600 }}>
          {ano}
        </Typography>
        <IconButton
          aria-label="Próximo ano"
          disabled={maximo !== undefined && String(ano) >= maximo.slice(0, 4)}
          onClick={() => setAno(ano + 1)}
        >
          <Seta para="direita" />
        </IconButton>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.5 }}>
        {Array.from({ length: 12 }, (_, i) => {
          const chave = `${ano}-${String(i + 1).padStart(2, '0')}`
          const data = dataDaChave(`${chave}-01`)
          const vazio = comRegistro !== undefined && !comRegistro.has(chave)
          const nome = data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
          return (
            <Button
              key={chave}
              autoFocus={chave === mes}
              variant={chave === mes ? 'contained' : 'text'}
              aria-label={vazio ? `${nome}, sem registros` : nome}
              aria-pressed={chave === mes}
              disabled={maximo !== undefined && chave > maximo}
              onClick={() => aoEscolher(chave)}
              sx={vazio && chave !== mes ? { color: 'text.secondary', fontWeight: 400 } : undefined}
            >
              {data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
            </Button>
          )
        })}
      </Box>
    </Box>
  )
}
