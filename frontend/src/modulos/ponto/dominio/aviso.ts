import { pausaAberta, preverHorarios, proximaEtapa } from './jornada'
import type { Adiamento, DiaDePonto, Etapa, PlanoDoDia, PreferenciasAviso } from './tipos'

/** Depois disso, a pessoa provavelmente não vai trabalhar, e o lembrete de entrada some. */
const LIMITE_DA_ENTRADA = 4 * 60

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
  plano: PlanoDoDia
  agora: number
  preferencias: PreferenciasAviso
  adiamento: Adiamento | null
}

/** Horário em que a próxima batida é esperada, se houver um. */
function horarioEsperado({ dia, plano, agora, preferencias }: Contexto, etapa: Etapa) {
  if (etapa !== 'entrada') return preverHorarios(dia, plano)[etapa]
  const lembrar = preferencias.entrada && plano.ativo && dia.tipo === undefined
  return lembrar && agora < plano.entrada + LIMITE_DA_ENTRADA ? plano.entrada : undefined
}

/** Aviso que deve estar ativo neste minuto, se houver. */
export function calcularAviso(contexto: Contexto): AvisoPonto | null {
  const { data, dia, plano, agora, preferencias, adiamento } = contexto
  const etapa = proximaEtapa(dia, plano)
  // Durante uma pausa, a previsão ainda está mudando.
  if (!etapa || pausaAberta(dia)) return null
  const previsto = horarioEsperado(contexto, etapa)
  if (previsto === undefined) return null

  const chave = `${data}:${etapa}:${previsto}`
  const base = { chave, etapa, previsto }

  if (agora < previsto) {
    const perto = agora >= previsto - preferencias.antecedencia
    return preferencias.antes && perto ? { ...base, id: `${chave}:antes`, tipo: 'antes' } : null
  }

  const inicio = adiamento?.chave === chave ? adiamento.ate : previsto
  // O lembrete de entrada tem a sua própria opção.
  return (preferencias.naHora || etapa === 'entrada') && agora >= inicio
    ? { ...base, id: `${chave}:hora:${inicio}`, tipo: 'hora' }
    : null
}
