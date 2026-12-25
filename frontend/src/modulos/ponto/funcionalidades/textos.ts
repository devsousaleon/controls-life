import { formatarDuracao, formatarHorario } from '../../../compartilhado/funcionalidades/tempo'
import type { AvisoPonto } from '../dominio/aviso'
import { minutosTrabalhados, preverHorarios, proximaEtapa } from '../dominio/jornada'
import type { DiaDePonto, Etapa } from '../dominio/tipos'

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

/** O que falta fazer no dia, em uma frase. */
export function mensagemDoDia(dia: DiaDePonto, agora: number): string {
  const etapa = proximaEtapa(dia)
  if (!etapa) return `Jornada encerrada, com ${formatarDuracao(minutosTrabalhados(dia))} trabalhadas.`
  const previsto = preverHorarios(dia)[etapa]
  if (previsto === undefined) return 'Registre a entrada quando começar a trabalhar.'
  return agora >= previsto
    ? `Hora de bater o ponto: ${NOMES[etapa].toLowerCase()}, prevista para ${formatarHorario(previsto)}.`
    : `${NOMES[etapa]} às ${formatarHorario(previsto)}, daqui a ${formatarDuracao(previsto - agora)}.`
}

export function textoDoAviso({ etapa, tipo, previsto }: AvisoPonto) {
  const horario = formatarHorario(previsto)
  return tipo === 'antes'
    ? { titulo: `${NOMES[etapa]} às ${horario}`, texto: 'Está quase na hora de bater o ponto.' }
    : { titulo: 'Hora de bater o ponto', texto: `${NOMES[etapa]}, prevista para ${horario}.` }
}
