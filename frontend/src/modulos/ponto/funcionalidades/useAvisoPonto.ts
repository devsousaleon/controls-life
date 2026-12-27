import { useEffect } from 'react'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { notificar } from '../../../compartilhado/infraestrutura/notificacaoNavegador'
import { pontoStore } from '../composicao'
import { calcularAviso } from '../dominio/aviso'
import { textoDoAviso } from './textos'
import { useTurno } from './useTurno'

/** Calcula o aviso do momento e dispara a notificação do navegador uma única vez. */
export function useAvisoPonto() {
  const { agora, dados, turno } = useTurno()
  const { preferencias, adiamento } = dados
  const { data, dia, plano, minutos } = turno
  const aviso = calcularAviso({ data, dia, plano, agora: minutos, preferencias, adiamento })

  useEffect(() => {
    if (!aviso || pontoStore.obter().avisosEnviados.includes(aviso.id)) return
    tentarSalvar(() => pontoStore.marcarAvisoEnviado(aviso.id))
    notificar({ ...textoDoAviso(aviso), id: aviso.id, destino: '#/ponto' })
    // O id muda sempre que há um novo aviso a disparar.
  }, [aviso?.id])

  return { aviso, agora, turno, preferencias }
}
