import { useEffect } from 'react'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { notificar } from '../../../compartilhado/infraestrutura/notificacaoNavegador'
import { pontoStore } from '../composicao'
import { calcularAviso } from '../dominio/aviso'
import { textoDoAviso } from './textos'
import { usePonto } from './usePonto'

/** Calcula o aviso do momento e dispara a notificação do navegador uma única vez. */
export function useAvisoPonto() {
  const agora = useAgora()
  const { dias, preferencias, adiamento } = usePonto()
  const aviso = calcularAviso({
    data: agora.dia,
    dia: dias[agora.dia] ?? {},
    agora: agora.minutos,
    preferencias,
    adiamento,
  })

  useEffect(() => {
    if (!aviso || pontoStore.obter().avisosEnviados.includes(aviso.id)) return
    tentarSalvar(() => pontoStore.marcarAvisoEnviado(aviso.id))
    notificar({ ...textoDoAviso(aviso), id: aviso.id, destino: '#/ponto' })
    // O id muda sempre que há um novo aviso a disparar.
  }, [aviso?.id])

  return { aviso, agora }
}
