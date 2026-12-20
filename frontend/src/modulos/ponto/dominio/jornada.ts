import { ETAPAS, type DiaDePonto, type Etapa } from './tipos'

/** Minutos entre cada batida e a anterior: 4h de trabalho, 2h de almoço, 4h de trabalho. */
export const INTERVALOS: Record<Exclude<Etapa, 'entrada'>, number> = {
  almoco: 4 * 60,
  volta: 2 * 60,
  saida: 4 * 60,
}

export const META_DIARIA = INTERVALOS.almoco + INTERVALOS.saida

/** Primeira etapa ainda não registrada, ou null com a jornada encerrada. */
export function proximaEtapa(dia: DiaDePonto): Etapa | null {
  return ETAPAS.find((etapa) => dia[etapa] === undefined) ?? null
}

/** Horários do dia: os registrados e, a partir do último deles, os previstos. */
export function preverHorarios(dia: DiaDePonto): DiaDePonto {
  if (dia.entrada === undefined) return {}
  const almoco = dia.almoco ?? dia.entrada + INTERVALOS.almoco
  const volta = dia.volta ?? almoco + INTERVALOS.volta
  const saida = dia.saida ?? volta + INTERVALOS.saida
  return { entrada: dia.entrada, almoco, volta, saida }
}

/** Com `agora`, conta também o período que ainda está em andamento. */
export function minutosTrabalhados(dia: DiaDePonto, agora?: number): number {
  const periodo = (inicio?: number, fim = agora) =>
    inicio === undefined || fim === undefined ? 0 : Math.max(0, fim - inicio)
  return periodo(dia.entrada, dia.almoco) + periodo(dia.volta, dia.saida)
}

export function diaCompleto(dia: DiaDePonto): boolean {
  return proximaEtapa(dia) === null
}

/** Só é possível bater o ponto depois da última batida. */
export function podeRegistrar(dia: DiaDePonto, agora: number): boolean {
  return proximaEtapa(dia) !== null && ETAPAS.every((e) => (dia[e] ?? -1) < agora)
}
