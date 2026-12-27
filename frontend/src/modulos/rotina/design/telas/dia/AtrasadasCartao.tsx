import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave, somarDias } from '../../../../../compartilhado/funcionalidades/tempo'
import type { Ocorrencia } from '../../../dominio/agenda'
import { moverTarefa, responderTarefa } from '../../../funcionalidades/acoes'
import { MoverDialog } from '../../componentes/MoverDialog'

const VISIVEIS = 3

function quando(data: string, hoje: string): string {
  if (data === somarDias(hoje, -1)) return 'Era para ontem'
  const dia = dataDaChave(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
  return `Era para ${dia}`
}

/** Tarefas avulsas de dias anteriores, para nenhuma ficar esquecida. */
export function AtrasadasCartao({ ocorrencias, hoje }: { ocorrencias: Ocorrencia[]; hoje: string }) {
  const [todas, setTodas] = useState(false)
  const [movendo, setMovendo] = useState<Ocorrencia | null>(null)
  if (ocorrencias.length === 0) return null
  const visiveis = todas ? ocorrencias : ocorrencias.slice(0, VISIVEIS)

  return (
    <Cartao sx={{ border: 1, borderColor: 'warning.main' }}>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Ficou para trás
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {visiveis.map((ocorrencia) => {
          const { tarefa, data } = ocorrencia
          return (
            <Box component="li" key={tarefa.id} sx={{ py: 1.25, borderTop: 1, borderColor: 'divider' }}>
              <Typography sx={{ overflowWrap: 'anywhere' }}>{tarefa.nome}</Typography>
              <Typography variant="body2" color="textSecondary">
                {quando(data, hoje)}
              </Typography>
              <Box
                role="group"
                aria-label={`Resolver ${tarefa.nome}`}
                sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}
              >
                <Button size="small" variant="outlined" onClick={() => moverTarefa(ocorrencia, hoje)}>
                  Passar para hoje
                </Button>
                <Button size="small" onClick={() => setMovendo(ocorrencia)}>
                  Reagendar
                </Button>
                <Button size="small" onClick={() => responderTarefa(tarefa.id, data, 'concluida')}>
                  Já fiz
                </Button>
                <Button size="small" onClick={() => responderTarefa(tarefa.id, data, 'pulada')}>
                  Descartar
                </Button>
              </Box>
            </Box>
          )
        })}
      </Box>
      {ocorrencias.length > VISIVEIS && (
        <Button onClick={() => setTodas(!todas)}>
          {todas ? 'Mostrar menos' : `Mostrar todas (${ocorrencias.length})`}
        </Button>
      )}
      {movendo && (
        <MoverDialog ocorrencia={movendo} sugestao={somarDias(hoje, 1)} aoFechar={() => setMovendo(null)} />
      )}
    </Cartao>
  )
}
