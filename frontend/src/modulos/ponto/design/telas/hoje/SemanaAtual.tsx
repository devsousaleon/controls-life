import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave, formatarData, formatarDuracao } from '../../../../../compartilhado/funcionalidades/tempo'
import type { Turno } from '../../../dominio/jornada'
import { resumirSemana, type LinhaHistorico } from '../../../dominio/resumo'
import { NOMES_DOS_TIPOS } from '../../../funcionalidades/textos'
import { usePonto } from '../../../funcionalidades/usePonto'
import { JornadaDialog } from '../../componentes/JornadaDialog'

function textoDoDia({ data, dia, meta, total }: LinhaHistorico, hoje: string): string {
  if (dia.entrada !== undefined) return data < hoje && dia.saida === undefined ? 'Sem saída' : formatarDuracao(total)
  if (dia.tipo) return NOMES_DOS_TIPOS[dia.tipo]
  if (meta === 0) return 'Folga'
  return data < hoje ? 'Sem registro' : `Meta ${formatarDuracao(meta)}`
}

/** Resumo da semana e acesso à jornada. */
export function SemanaAtual({ turno }: { turno: Turno }) {
  const dados = usePonto()
  const [editando, setEditando] = useState(false)
  const { linhas, meta, total } = resumirSemana(dados, { dia: turno.data, minutos: turno.minutos })

  return (
    <Cartao>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <Box sx={{ mr: 'auto' }}>
          <Typography variant="h2">Esta semana</Typography>
          <Typography variant="body2" color="textSecondary">
            {formatarDuracao(total)} de {formatarDuracao(meta)}
          </Typography>
        </Box>
        <Button variant="outlined" onClick={() => setEditando(true)}>
          Minha jornada
        </Button>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(6.5rem, 1fr))', gap: 1 }}>
        {linhas.map((linha) => {
          const hoje = linha.data === turno.data
          return (
            <Box
              key={linha.data}
              aria-current={hoje ? 'date' : undefined}
              sx={{
                p: 1.25,
                borderRadius: '10px',
                textAlign: 'center',
                bgcolor: linha.dia.entrada === undefined
                  ? 'action.hover'
                  : 'color-mix(in srgb, var(--mui-palette-primary-main) 16%, transparent)',
                outline: hoje ? '2px solid' : 'none',
                outlineColor: 'primary.main',
              }}
            >
              <Typography variant="body2" color="textSecondary">
                {hoje ? 'Hoje' : formatarData(dataDaChave(linha.data), { weekday: 'short', day: 'numeric' })}
              </Typography>
              <Typography sx={{ fontWeight: 600 }}>{textoDoDia(linha, turno.data)}</Typography>
            </Box>
          )
        })}
      </Box>
      {editando && <JornadaDialog hoje={turno.data} aoFechar={() => setEditando(false)} />}
    </Cartao>
  )
}
