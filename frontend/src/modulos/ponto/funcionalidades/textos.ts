import { formatarHorario } from '../../../compartilhado/funcionalidades/tempo'
import type { AvisoPonto } from '../dominio/aviso'
import type { Etapa } from '../dominio/tipos'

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

export function textoDoAviso({ etapa, tipo, previsto }: AvisoPonto) {
  const horario = formatarHorario(previsto)
  return tipo === 'antes'
    ? { titulo: `${NOMES[etapa]} às ${horario}`, texto: 'Está quase na hora de bater o ponto.' }
    : { titulo: 'Hora de bater o ponto', texto: `${NOMES[etapa]}, prevista para ${horario}.` }
}
