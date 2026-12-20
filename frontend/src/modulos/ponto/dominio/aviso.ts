import { preverHorarios, proximaEtapa } from './jornada'
import type { Adiamento, DiaDePonto, Etapa, PreferenciasAviso } from './tipos'

export const ANTECEDENCIA = 5

export interface AvisoPonto {
  /** Muda a cada novo disparo, inclusive depois de adiar. */
  id: string
  /** Identifica a batida esperada; é a chave usada para adiar. */
  chave: string
  tipo: 'antes' | 'hora'
  etapa: Etapa
  previsto: number
}

interface Contexto {
  data: string
  dia: DiaDePonto
  agora: number
  preferencias: PreferenciasAviso
  adiamento: Adiamento | null
}

/** Aviso que deve estar ativo neste minuto, se houver. */
export function calcularAviso(contexto: Contexto): AvisoPonto | null {
  const { data, dia, agora, preferencias, adiamento } = contexto
  const etapa = proximaEtapa(dia)
  const previsto = etapa ? preverHorarios(dia)[etapa] : undefined
  if (!etapa || previsto === undefined) return null

  const chave = `${data}:${etapa}:${previsto}`
  const base = { chave, etapa, previsto }

  if (agora < previsto) {
    const perto = agora >= previsto - ANTECEDENCIA
    return preferencias.antes && perto ? { ...base, id: `${chave}:antes`, tipo: 'antes' } : null
  }

  const inicio = adiamento?.chave === chave ? adiamento.ate : previsto
  return preferencias.naHora && agora >= inicio
    ? { ...base, id: `${chave}:hora:${inicio}`, tipo: 'hora' }
    : null
}
