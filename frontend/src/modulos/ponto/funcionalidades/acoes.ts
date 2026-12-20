import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { formatarHorario } from '../../../compartilhado/funcionalidades/tempo'
import type { Agora } from '../../../compartilhado/funcionalidades/useAgora'
import { pontoStore } from '../composicao'
import type { DiaDePonto } from '../dominio/tipos'
import { NOMES } from './textos'

/** Grava ou remove um dia e oferece desfazer. */
export function salvarDia(data: string, dia: DiaDePonto | null) {
  const anterior = pontoStore.obter().dias[data] ?? null
  pontoStore.salvarDia(data, dia)
  mostrarRetorno(dia ? 'Registro salvo.' : 'Registro excluído.', () =>
    pontoStore.salvarDia(data, anterior),
  )
}

export function baterPonto(agora: Agora) {
  const anterior = pontoStore.obter().dias[agora.dia] ?? null
  const etapa = pontoStore.registrar(agora)
  if (!etapa) {
    mostrarRetorno('Você acabou de bater o ponto. Espere um minuto para registrar o próximo.')
    return
  }
  mostrarRetorno(`${NOMES[etapa]}: ${formatarHorario(agora.minutos)}`, () =>
    pontoStore.salvarDia(agora.dia, anterior),
  )
}
