import { useEffect } from 'react'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { notificar } from '../../../compartilhado/infraestrutura/notificacaoNavegador'
import { rotinaStore } from '../composicao'
import { lembretesAtivos, resumoDaManha } from '../dominio/lembretes'
import { textoDoLembrete } from './textos'
import { useRotina } from './useRotina'

/** Calcula os lembretes do momento e dispara cada notificação uma única vez. */
export function useLembretes() {
  const agora = useAgora()
  const dados = useRotina()
  const lembretes = lembretesAtivos(dados, agora)
  const resumo = resumoDaManha(dados, agora)

  const pendentes = lembretes.map((l) => ({ id: l.id, ...textoDoLembrete(l) }))
  if (resumo) {
    const total = resumo.nomes.length
    pendentes.push({
      id: resumo.id,
      titulo: total === 1 ? 'Você tem 1 tarefa hoje' : `Você tem ${total} tarefas hoje`,
      texto: resumo.nomes.join(', '),
    })
  }

  useEffect(() => {
    const enviados = rotinaStore.obter().lembretesEnviados
    const novos = pendentes.filter((p) => !enviados.includes(p.id))
    if (novos.length === 0) return
    tentarSalvar(() => rotinaStore.marcarEnviados(novos.map((n) => n.id), agora.dia))
    novos.forEach((novo) => notificar({ ...novo, destino: '#/rotina' }))
    // Os ids mudam sempre que há um novo lembrete a disparar.
  }, [pendentes.map((p) => p.id).join('|')])

  return { agora, atual: lembretes.find((l) => l.tipo === 'hora') ?? null }
}
