import { useEffect } from 'react'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { notificar } from '../../../compartilhado/infraestrutura/notificacaoNavegador'
import { programa } from '../../../compartilhado/infraestrutura/programa'
import type { Turno } from '../dominio/jornada'
import { baterPonto } from './acoes'
import { acaoDoTurno, resumoDoTurno } from './textos'

/** Mantém o menu da bandeja em dia e atende o "Bater ponto" dela e do atalho global. */
export function useBandeja(turno: Turno) {
  const agora = useAgora()
  const resumo = resumoDoTurno(turno)
  const acao = acaoDoTurno(turno)

  useEffect(() => programa()?.ponto.mostrar({ resumo, acao }), [resumo, acao])

  useEffect(
    () =>
      programa()?.ponto.aoBater(() => {
        const texto = acao ? baterPonto(agora) : 'A jornada de hoje já foi encerrada.'
        // A janela pode estar escondida, então o resultado também vai como notificação.
        if (texto) notificar({ titulo: 'Controle de ponto', texto, id: 'ponto-bandeja', destino: '#/ponto' })
      }),
    [agora, acao],
  )
}
