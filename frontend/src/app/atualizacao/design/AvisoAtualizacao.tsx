import { useState } from 'react'
import { Button, Dialog, DialogContent, DialogContentText, DialogTitle, LinearProgress } from '@mui/material'
import { CartaoAviso } from '../../../compartilhado/design/CartaoAviso'
import { ehAndroid } from '../../../compartilhado/infraestrutura/android'
import type { EstadoAtualizacao } from '../../../compartilhado/infraestrutura/programa'
import { abrirNotasDaNova } from '../../notas/funcionalidades/janelaDeNotas'
import { pedirAtualizacao, useAtualizacao } from '../funcionalidades/atualizacao'

const atualizar = () => pedirAtualizacao((api) => api.atualizar())

/** No Windows, a versão nova é baixada antes de avisar. No Android, só depois que a pessoa toca. */
function deveAvisar({ fase, novaVersao }: EstadoAtualizacao) {
  if (fase === 'pronta' || fase === 'recusada') return true
  return ehAndroid() && (fase === 'disponivel' || fase === 'baixando' || (fase === 'erro' && novaVersao !== null))
}

/** Avisa que há uma versão para instalar, ou que a última instalação falhou. */
export function AvisoAtualizacao() {
  const estado = useAtualizacao()
  const [dispensado, setDispensado] = useState('')

  if (!estado) return null
  const { fase } = estado
  if (fase === 'instalando') {
    return (
      <Dialog open fullWidth maxWidth="xs">
        <DialogTitle>Atualizando para a versão {estado.novaVersao}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>{estado.mensagem}</DialogContentText>
          <LinearProgress aria-label="Preparando a atualização" />
        </DialogContent>
      </Dialog>
    )
  }

  const aviso = `${fase} ${estado.novaVersao}`
  if (!deveAvisar(estado) || dispensado === aviso) return null
  if (fase === 'baixando') {
    const porcento = estado.total ? Math.floor((estado.baixado / estado.total) * 100) : 0
    return (
      <CartaoAviso
        titulo={`Baixando a versão ${estado.novaVersao}`}
        texto={`${porcento}%`}
        acoes={<Button onClick={() => pedirAtualizacao((api) => api.cancelar())}>Cancelar</Button>}
      />
    )
  }
  const falhou = fase === 'recusada' || fase === 'erro'
  return (
    <CartaoAviso
      titulo={falhou ? 'A atualização não foi concluída' : 'Nova versão do Controls Life'}
      texto={estado.mensagem}
      acoes={
        <>
          {fase !== 'recusada' && (
            <Button variant="contained" onClick={atualizar}>
              {fase === 'erro' ? 'Tentar de novo' : 'Atualizar agora'}
            </Button>
          )}
          {estado.notas && estado.novaVersao && !falhou && (
            <Button onClick={() => abrirNotasDaNova(estado.novaVersao ?? '', estado.notas)}>O que muda</Button>
          )}
          <Button onClick={() => setDispensado(aviso)}>{falhou ? 'Entendi' : 'Depois'}</Button>
        </>
      }
    />
  )
}
