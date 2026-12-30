import { Alert, Box, Button, FormControlLabel, LinearProgress, Switch, Typography } from '@mui/material'
import { ehAndroid } from '../../../compartilhado/infraestrutura/android'
import type { EstadoAtualizacao } from '../../../compartilhado/infraestrutura/programa'
import { abrirHistorico, abrirNotasDaNova } from '../../notas/funcionalidades/janelaDeNotas'
import { pedirAtualizacao, useAtualizacao } from '../funcionalidades/atualizacao'

const mb = (bytes: number) => (bytes / 1048576).toFixed(0)

const GRAVIDADE: Partial<Record<EstadoAtualizacao['fase'], 'success' | 'info' | 'warning'>> = {
  atual: 'success',
  atualizado: 'success',
  disponivel: 'info',
  pronta: 'info',
  cancelada: 'info',
  recusada: 'warning',
  erro: 'warning',
}

/** Versão em uso e busca de novas versões no GitHub. No navegador não aparece. */
export function PainelAtualizacao({ aoFechar }: { aoFechar: () => void }) {
  const estado = useAtualizacao()
  if (!estado) return null
  const { fase, ocupado, instalado } = estado
  const gravidade = GRAVIDADE[fase]
  const temNova = ['disponivel', 'pronta', 'recusada'].includes(fase)

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box>
        <Typography sx={{ fontWeight: 600 }}>Atualizações</Typography>
        <Typography variant="body2" color="textSecondary">
          Versão {estado.versao}
          {estado.verificadaEm &&
            ` · última busca em ${new Date(estado.verificadaEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`}
        </Typography>
      </Box>
      {gravidade && <Alert severity={gravidade}>{estado.mensagem}</Alert>}
      {fase === 'baixando' && (
        <Box>
          <LinearProgress
            variant="determinate"
            value={estado.total ? (estado.baixado / estado.total) * 100 : 0}
            aria-label="Download da atualização"
          />
          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
            {estado.mensagem} {mb(estado.baixado)} de {mb(estado.total)} MB
          </Typography>
        </Box>
      )}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {temNova && instalado && (
          <Button variant="contained" disabled={ocupado} onClick={() => pedirAtualizacao((api) => api.atualizar())}>
            {ehAndroid() ? 'Atualizar' : 'Atualizar e reiniciar'}
          </Button>
        )}
        <Button disabled={ocupado} onClick={() => pedirAtualizacao((api) => api.verificar())}>
          {fase === 'verificando' ? 'Procurando…' : 'Procurar agora'}
        </Button>
        {temNova && estado.notas && (
          <Button
            onClick={() => {
              aoFechar()
              abrirNotasDaNova(estado.novaVersao ?? '', estado.notas)
            }}
          >
            O que muda
          </Button>
        )}
        <Button
          onClick={() => {
            aoFechar()
            abrirHistorico()
          }}
        >
          Notas de atualização
        </Button>
        {fase === 'baixando' && <Button onClick={() => pedirAtualizacao((api) => api.cancelar())}>Cancelar</Button>}
      </Box>
      {instalado ? (
        <FormControlLabel
          label={
            ehAndroid()
              ? 'Procurar novas versões ao abrir'
              : 'Baixar novas versões sozinho e instalar na próxima abertura'
          }
          control={
            <Switch checked={estado.ativa} onChange={(_, ativa) => pedirAtualizacao((api) => api.mudarAtiva(ativa))} />
          }
        />
      ) : (
        <Typography variant="body2" color="textSecondary">
          A instalação automática só funciona no programa instalado.
        </Typography>
      )}
    </Box>
  )
}
