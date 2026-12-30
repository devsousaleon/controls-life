import { useState } from 'react'
import { Button, Dialog, DialogContent, DialogContentText, DialogTitle, LinearProgress } from '@mui/material'
import { CartaoAviso } from '../../../compartilhado/design/CartaoAviso'
import { abrirNotasDaNova } from '../../notas/funcionalidades/janelaDeNotas'
import { pedirAtualizacao, useAtualizacao } from '../funcionalidades/atualizacao'

/** Avisa que há uma versão pronta para instalar, ou que a última instalação falhou. */
export function AvisoAtualizacao() {
  const estado = useAtualizacao()
  const [dispensado, setDispensado] = useState('')

  if (!estado) return null
  if (estado.fase === 'instalando') {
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

  const aviso = `${estado.fase} ${estado.novaVersao}`
  if (!['pronta', 'recusada'].includes(estado.fase) || dispensado === aviso) return null
  const pronta = estado.fase === 'pronta'
  return (
    <CartaoAviso
      titulo={pronta ? 'Nova versão do Controls Life' : 'A atualização não foi concluída'}
      texto={estado.mensagem}
      acoes={
        <>
          {pronta && (
            <Button variant="contained" onClick={() => pedirAtualizacao((api) => api.atualizar())}>
              Atualizar agora
            </Button>
          )}
          {pronta && estado.notas && estado.novaVersao && (
            <Button onClick={() => abrirNotasDaNova(estado.novaVersao ?? '', estado.notas)}>O que muda</Button>
          )}
          <Button onClick={() => setDispensado(aviso)}>{pronta ? 'Depois' : 'Entendi'}</Button>
        </>
      }
    />
  )
}
