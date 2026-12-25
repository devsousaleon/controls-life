import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { formatarHorario } from '../../../compartilhado/funcionalidades/tempo'
import type { Agora } from '../../../compartilhado/funcionalidades/useAgora'
import { pontoStore } from '../composicao'
import type { DiaDePonto, Etapa } from '../dominio/tipos'
import { NOMES } from './textos'

/** Grava ou remove um dia e oferece desfazer. Devolve false se não foi possível salvar. */
export function salvarDia(data: string, dia: DiaDePonto | null): boolean {
  const anterior = pontoStore.obter().dias[data] ?? null
  if (!tentarSalvar(() => pontoStore.salvarDia(data, dia))) return false
  mostrarRetorno(dia ? 'Registro salvo.' : 'Registro excluído.', () =>
    pontoStore.salvarDia(data, anterior),
  )
  return true
}

export function baterPonto(agora: Agora) {
  const anterior = pontoStore.obter().dias[agora.dia] ?? null
  let etapa = null as Etapa | null
  const salvou = tentarSalvar(() => {
    etapa = pontoStore.registrar(agora)
  })
  if (!salvou) return
  if (!etapa) {
    mostrarRetorno('Você acabou de bater o ponto. Espere um minuto para registrar o próximo.')
    return
  }
  mostrarRetorno(`${NOMES[etapa]}: ${formatarHorario(agora.minutos)}`, () =>
    pontoStore.salvarDia(agora.dia, anterior),
  )
}
