import { formatarDuracao, formatarHorario } from '../../../compartilhado/funcionalidades/tempo'
import type { AvisoPonto } from '../dominio/aviso'
import {
  minutosTrabalhados,
  pausaAberta,
  preverHorarios,
  proximaEtapa,
  type Turno,
} from '../dominio/jornada'
import type { DiaDePonto, Etapa, TipoDeDia } from '../dominio/tipos'

export const NOMES: Record<Etapa, string> = {
  entrada: 'Entrada',
  almoco: 'Saída para almoço',
  volta: 'Volta do almoço',
  saida: 'Saída',
}

export const ACOES: Record<Etapa, string> = {
  entrada: 'Registrar entrada',
  almoco: 'Registrar almoço',
  volta: 'Registrar volta',
  saida: 'Registrar saída',
}

export const NOMES_DOS_TIPOS: Record<TipoDeDia, string> = {
  trabalho: 'Trabalho',
  folga: 'Folga',
  feriado: 'Feriado',
  ferias: 'Férias',
  atestado: 'Atestado',
  falta: 'Falta',
}

export const textoDasPausas = (dia: DiaDePonto): string =>
  (dia.pausas ?? [])
    .map((p) => `${formatarHorario(p.inicio)}–${p.fim === undefined ? '…' : formatarHorario(p.fim)}`)
    .join(', ')

export function textoDoAviso({ etapa, tipo, previsto }: AvisoPonto) {
  const horario = formatarHorario(previsto)
  if (tipo === 'antes') {
    return { titulo: `${NOMES[etapa]} às ${horario}`, texto: 'Está quase na hora de bater o ponto.' }
  }
  return etapa === 'entrada'
    ? { titulo: 'Já começou a trabalhar?', texto: `Sua entrada costuma ser às ${horario}.` }
    : { titulo: 'Hora de bater o ponto', texto: `${NOMES[etapa]}, prevista para ${horario}.` }
}

/** Nome da próxima batida, ou null com a jornada encerrada. */
export function acaoDoTurno({ dia, plano }: Turno): string | null {
  if (pausaAberta(dia)) return 'Encerrar pausa'
  const etapa = proximaEtapa(dia, plano)
  return etapa && ACOES[etapa]
}

/** Resumo curto do dia, mostrado na bandeja do Windows. */
export function resumoDoTurno({ dia, plano, minutos }: Turno): string {
  if (dia.entrada === undefined) return dia.tipo ? NOMES_DOS_TIPOS[dia.tipo] : 'Sem entrada registrada'
  const total = formatarDuracao(minutosTrabalhados(dia, minutos))
  if (dia.saida !== undefined) return `Jornada encerrada, com ${total}`
  if (pausaAberta(dia)) return `Em pausa, com ${total} trabalhadas`
  const { saida } = preverHorarios(dia, plano, minutos)
  return `${total} trabalhadas${saida === undefined ? '' : `, saída às ${formatarHorario(saida)}`}`
}
