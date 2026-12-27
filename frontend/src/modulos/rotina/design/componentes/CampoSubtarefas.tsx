import { useState } from 'react'
import { Box, Button, IconButton, TextField, Typography } from '@mui/material'
import { IconeLixeira } from '../../../../compartilhado/design/icones'
import { novoId } from '../../../../compartilhado/funcionalidades/novoId'
import type { Subtarefa } from '../../dominio/tipos'

interface Props {
  subtarefas: Subtarefa[]
  aoMudar: (subtarefas: Subtarefa[]) => void
}

/** Passos da tarefa. Enter cria o próximo; os que ficarem em branco são ignorados ao salvar. */
export function CampoSubtarefas({ subtarefas, aoMudar }: Props) {
  const [nova, setNova] = useState<string | null>(null)
  // Vazia, a lista mostra uma linha pronta para digitar. Ela só passa a existir com texto.
  const [primeira] = useState(novoId)
  const linhas = subtarefas.length > 0 ? subtarefas : [{ id: primeira, nome: '' }]

  function adicionar() {
    const id = novoId()
    setNova(id)
    aoMudar([...linhas, { id, nome: '' }])
  }

  return (
    <Box role="group" aria-label="Subtarefas" sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="body2" color="textSecondary">Subtarefas</Typography>
      {linhas.map(({ id, nome }, i) => (
        <Box key={id} sx={{ display: 'flex', gap: 0.5 }}>
          <TextField
            fullWidth
            size="small"
            autoFocus={id === nova || (id === primeira && nome === '')}
            value={nome}
            onChange={(e) =>
              aoMudar(linhas.map((s) => (s.id === id ? { ...s, nome: e.target.value } : s)))
            }
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              adicionar()
            }}
            slotProps={{ htmlInput: { 'aria-label': `Subtarefa ${i + 1}`, maxLength: 80 } }}
          />
          <IconButton
            aria-label={`Remover subtarefa ${i + 1}`}
            onClick={() => aoMudar(subtarefas.filter((s) => s.id !== id))}
          >
            <IconeLixeira fontSize="small" />
          </IconButton>
        </Box>
      ))}
      <Button onClick={adicionar} sx={{ justifySelf: 'start', ml: -1 }}>
        Adicionar subtarefa
      </Button>
    </Box>
  )
}
