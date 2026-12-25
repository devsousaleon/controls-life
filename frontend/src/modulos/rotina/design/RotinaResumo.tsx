import { useState } from 'react'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { tarefasDoDia } from '../dominio/agenda'
import { useRotina } from '../funcionalidades/useRotina'
import { ListaTarefas } from './componentes/ListaTarefas'
import { TarefaDialog, type AberturaTarefa } from './componentes/TarefaDialog'

/** Cartão da rotina na tela Hoje. */
export function RotinaResumo() {
  const agora = useAgora()
  const agenda = useRotina()
  const [aberta, setAberta] = useState<AberturaTarefa | null>(null)

  return (
    <>
      <ListaTarefas
        ocorrencias={tarefasDoDia(agenda, agora.dia)}
        agora={agora}
        aoEditar={(ocorrencia) => setAberta({ data: agora.dia, ocorrencia })}
        aoAdicionar={() => setAberta({ data: agora.dia })}
      />
      {aberta && <TarefaDialog {...aberta} aoFechar={() => setAberta(null)} />}
    </>
  )
}
