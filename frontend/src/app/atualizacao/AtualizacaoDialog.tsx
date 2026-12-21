import { useState, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  LinearProgress,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import type { EstadoAtualizacao } from '../../compartilhado/infraestrutura/desktop'
import { executar, useAtualizacao } from './useAtualizacao'

const mb = (bytes: number) => (bytes / 1048576).toFixed(1)

const gravidade = (fase: EstadoAtualizacao['phase']) =>
  fase === 'error' || fase === 'blocked'
    ? 'warning'
    : fase === 'available' || fase === 'ready'
      ? 'info'
      : fase === 'current' || fase === 'updated'
        ? 'success'
        : null

/** Versão instalada, busca de novas versões e a conexão com o repositório do GitHub. */
export function AtualizacaoDialog({ aoFechar }: { aoFechar: () => void }) {
  const estado = useAtualizacao()
  const [erro, setErro] = useState<string | null>(null)
  const [repositorio, setRepositorio] = useState<string | null>(null)
  const [token, setToken] = useState('')

  async function rodar(acao: Parameters<typeof executar>[0]) {
    setErro(null)
    setErro(await executar(acao))
  }

  if (!estado) {
    return (
      <Dialog open onClose={aoFechar} fullWidth maxWidth="sm">
        <DialogTitle>Atualizações</DialogTitle>
        <DialogContent>
          <LinearProgress aria-label="Carregando" />
        </DialogContent>
      </Dialog>
    )
  }

  const ocupado = estado.busy
  const campoRepositorio = repositorio ?? estado.repository
  const baixando = estado.phase === 'downloading'
  const tipo = gravidade(estado.phase)

  function conectar(evento: FormEvent) {
    evento.preventDefault()
    void rodar((api) => api.connect({ repository: campoRepositorio, token, enabled: estado!.enabled || !estado!.configured })).then(
      () => setToken(''),
    )
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="sm">
      <DialogTitle>Atualizações</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        <Box>
          <Typography>
            Versão instalada: <strong>{estado.currentVersion}</strong>
            {estado.latestVersion && estado.latestVersion !== estado.currentVersion && (
              <> · Última publicada: <strong>{estado.latestVersion}</strong></>
            )}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {estado.lastCheckedAt
              ? `Última consulta: ${new Date(estado.lastCheckedAt).toLocaleString('pt-BR')}`
              : 'Ainda não houve consulta ao GitHub.'}
          </Typography>
        </Box>

        {tipo ? (
          <Alert severity={tipo}>{estado.message}</Alert>
        ) : (
          <Typography color="textSecondary">{estado.message}</Typography>
        )}
        {erro && erro !== estado.message && <Alert severity="error">{erro}</Alert>}

        {baixando && (
          <Box sx={{ display: 'grid', gap: 0.5 }}>
            <LinearProgress
              variant="determinate"
              value={estado.total ? Math.floor((estado.downloaded / estado.total) * 100) : 0}
              aria-label="Download da atualização"
            />
            <Typography variant="body2" color="textSecondary">
              {mb(estado.downloaded)} de {mb(estado.total)} MB
            </Typography>
          </Box>
        )}
        {ocupado && !baixando && <LinearProgress aria-label="Consultando o GitHub" />}

        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {estado.canUpdate && (
            <Button variant="contained" disabled={ocupado} onClick={() => rodar((api) => api.update())}>
              {estado.phase === 'ready' ? 'Instalar e reiniciar' : 'Baixar e instalar'}
            </Button>
          )}
          <Button
            variant={estado.canUpdate ? 'outlined' : 'contained'}
            disabled={ocupado || !estado.configured}
            onClick={() => rodar((api) => api.check())}
          >
            Procurar atualização
          </Button>
          {ocupado && ['checking', 'downloading'].includes(estado.phase) && (
            <Button color="inherit" onClick={() => rodar((api) => api.cancel())}>
              {baixando ? 'Cancelar download' : 'Cancelar'}
            </Button>
          )}
        </Box>

        {!estado.supported && (
          <Typography variant="body2" color="textSecondary">
            A instalação automática funciona no ControlsLife.exe portátil. Aqui é possível consultar
            as versões; no desenvolvimento, o código segue pelo Git.
          </Typography>
        )}

        <FormControlLabel
          control={
            <Switch
              checked={estado.configured && estado.enabled}
              disabled={ocupado || !estado.configured}
              onChange={(e) => rodar((api) => api.enable(e.target.checked))}
            />
          }
          label="Verificar e instalar novas versões ao abrir"
        />

        <Divider />

        <Box component="form" onSubmit={conectar} sx={{ display: 'grid', gap: 1.5 }}>
          <Typography variant="subtitle2">Repositório no GitHub</Typography>
          <TextField
            label="Repositório"
            placeholder="usuario/projeto"
            size="small"
            value={campoRepositorio}
            disabled={ocupado}
            onChange={(e) => setRepositorio(e.target.value)}
          />
          <TextField
            label="Token (opcional)"
            type="password"
            size="small"
            autoComplete="off"
            value={token}
            disabled={ocupado}
            onChange={(e) => setToken(e.target.value)}
            helperText={
              estado.authenticated
                ? 'Há um token salvo, protegido pelo Windows. Deixe em branco para mantê-lo.'
                : 'Só para repositório privado: um token com leitura de conteúdo (Contents: read). Fica protegido pelo Windows.'
            }
          />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button type="submit" variant="outlined" disabled={ocupado || !campoRepositorio.trim()}>
              Salvar e testar
            </Button>
            <Button
              color="inherit"
              disabled={ocupado || !estado.configured}
              onClick={() =>
                void rodar((api) => api.disconnect()).then(() => {
                  setRepositorio(null)
                  setToken('')
                })
              }
            >
              Desconectar
            </Button>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={aoFechar}>Fechar</Button>
      </DialogActions>
    </Dialog>
  )
}
