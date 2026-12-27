import { useState, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import { formatarHorario } from '../../../../compartilhado/funcionalidades/tempo'
import { MODELOS, tarefasDaRotina } from '../../dominio/rotinas'
import { aplicarModelo, criarRotina, removerRotina, renomearRotina } from '../../funcionalidades/acoes'
import { horarioDaTarefa, textoDaRepeticao } from '../../funcionalidades/textos'
import { useRotina } from '../../funcionalidades/useRotina'
import { validarNome } from '../../validacao/validarNome'
import type { AberturaTarefa } from './TarefaDialog'

interface Props {
  /** Null para criar. */
  id: string | null
  hoje: string
  aoCriar: (id: string) => void
  aoAbrirTarefa: (abertura: AberturaTarefa) => void
  aoFechar: () => void
}

/** Cria uma rotina, em branco ou de um modelo, e cuida das tarefas dela. */
export function RotinaDialog({ id, hoje, aoCriar, aoAbrirTarefa, aoFechar }: Props) {
  const dados = useRotina()
  const rotinas = dados.rotinas.filter((r) => !r.removida)
  const rotina = rotinas.find((r) => r.id === id)
  const [nome, setNome] = useState(rotina?.nome ?? '')
  const [erro, setErro] = useState<string | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const tarefas = id ? tarefasDaRotina(dados, id, hoje) : []
  const modelos = MODELOS.filter((m) => !rotinas.some((r) => r.nome === m.nome))

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const problema = validarNome(nome, rotinas, id ?? undefined)
    if (problema) {
      setErro(problema)
      return
    }
    if (id) {
      if (nome.trim() === rotina?.nome || renomearRotina(id, nome)) aoFechar()
      return
    }
    const nova = criarRotina(nome)
    if (nova) aoCriar(nova)
  }

  const excluir = (comTarefas: boolean) => {
    if (id && removerRotina(id, hoje, comTarefas)) aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      {/* Sem caixa própria, para só o conteúdo rolar e os botões ficarem à vista. */}
      <form onSubmit={enviar} noValidate style={{ display: 'contents' }}>
        <DialogTitle>{id ? 'Editar rotina' : 'Criar rotina'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2 }}>
          <TextField
            autoFocus={!id}
            label="Nome da rotina"
            sx={{ mt: 1 }}
            value={nome}
            error={erro !== null}
            helperText={erro}
            onChange={(e) => {
              setNome(e.target.value)
              setErro(null)
            }}
          />
          {id && (
            <Box>
              <Typography variant="h2" component="h3">
                Tarefas
              </Typography>
              {tarefas.length === 0 && (
                <Typography color="textSecondary" sx={{ py: 1 }}>
                  Nenhuma tarefa ainda.
                </Typography>
              )}
              {tarefas.map(({ tarefa, proxima }) => (
                <ButtonBase
                  key={tarefa.id}
                  onClick={() =>
                    aoAbrirTarefa({
                      data: proxima,
                      ocorrencia: { tarefa, data: proxima, situacao: null, feitas: [] },
                    })
                  }
                  sx={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    py: 1,
                    borderTop: 1,
                    borderColor: 'divider',
                    '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
                  }}
                >
                  <Typography component="span" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                    {tarefa.nome}
                  </Typography>
                  <Typography component="span" variant="body2" color="textSecondary">
                    {[horarioDaTarefa(tarefa), textoDaRepeticao(tarefa)].filter(Boolean).join(' · ')}
                  </Typography>
                </ButtonBase>
              ))}
              <Button sx={{ mt: 1, ml: -1 }} onClick={() => aoAbrirTarefa({ data: hoje, rotinaId: id })}>
                Adicionar tarefa
              </Button>
            </Box>
          )}
          {!id && modelos.length > 0 && (
            <Box>
              <Typography color="textSecondary">Ou comece com uma pronta:</Typography>
              {modelos.map((modelo) => (
                <Box
                  key={modelo.nome}
                  sx={{ display: 'flex', gap: 2, alignItems: 'center', py: 1.5, borderBottom: 1, borderColor: 'divider' }}
                >
                  <Box sx={{ flex: 1 }}>
                    <Typography>
                      {modelo.nome}, {modelo.periodo}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {modelo.tarefas.map((t) => `${formatarHorario(t.inicio)} ${t.nome}`).join(', ')}
                    </Typography>
                  </Box>
                  <Button
                    variant="outlined"
                    aria-label={`Usar ${modelo.nome}`}
                    onClick={() => {
                      if (aplicarModelo(modelo, hoje)) aoFechar()
                    }}
                  >
                    Usar
                  </Button>
                </Box>
              ))}
            </Box>
          )}
          {excluindo && (
            <Alert severity="warning">
              O que fazer com as tarefas desta rotina? Os dias passados não mudam.
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                <Button size="small" color="inherit" onClick={() => excluir(false)}>
                  Manter sem a rotina
                </Button>
                <Button size="small" color="error" onClick={() => excluir(true)}>
                  Excluir também
                </Button>
              </Box>
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          {id && (
            <Button
              color="error"
              sx={{ mr: 'auto' }}
              onClick={() => (tarefas.length > 0 ? setExcluindo(true) : excluir(false))}
            >
              Excluir
            </Button>
          )}
          <Button onClick={aoFechar}>Cancelar</Button>
          <Button type="submit" variant="contained">
            {id ? 'Salvar' : 'Criar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
