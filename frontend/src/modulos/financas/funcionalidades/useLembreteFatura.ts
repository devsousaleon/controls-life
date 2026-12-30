import { useEffect } from 'react'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { notificar } from '../../../compartilhado/infraestrutura/notificacaoNavegador'
import { financasStore } from '../composicao'
import { lembreteDaFatura } from '../dominio/cartao'
import { textoDoLembrete } from './textos'
import { useFinancas } from './useFinancas'
import { useReais } from './useReais'

const notificado = (id: string) => `notificado:${id}`
const dispensado = (id: string) => `dispensado:${id}`

/** Lembrete da fatura que está para vencer. Notifica uma vez antes e outra no dia. */
export function useLembreteFatura() {
  const { dia: hoje } = useAgora()
  const livro = useFinancas()
  const reais = useReais()
  const lembrete = lembreteDaFatura(livro, hoje)
  const texto = lembrete && textoDoLembrete(lembrete, hoje, reais)

  useEffect(() => {
    if (!lembrete || !texto || financasStore.obter().avisos.includes(notificado(lembrete.id))) return
    tentarSalvar(() => financasStore.marcarAviso(notificado(lembrete.id)))
    notificar({ ...texto, id: 'financas-fatura', destino: '#/financas' })
    // O id muda quando há um novo lembrete a disparar.
  }, [lembrete?.id])

  return {
    hoje,
    lembrete: lembrete && texto && !livro.avisos.includes(dispensado(lembrete.id)) ? { ...lembrete, ...texto } : null,
    dispensar: (id: string) => tentarSalvar(() => financasStore.marcarAviso(dispensado(id))),
  }
}
