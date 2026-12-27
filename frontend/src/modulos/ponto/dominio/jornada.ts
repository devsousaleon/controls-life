import { diaDaSemana, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import { ETAPAS, type DiaDePonto, type Etapa, type Jornada, type PlanoDoDia } from './tipos'

const DIA = 24 * 60
/** Por quanto tempo um turno continua aberto depois da saída prevista. */
const TOLERANCIA = 4 * 60
/** Um turno aberto sempre continua até as 3h, para quem faz hora extra depois da meia-noite. */
const MADRUGADA = DIA + 3 * 60

/** Jornada que vale no dia. */
export const jornadaDoDia = (jornadas: Jornada[], data: string): Jornada =>
  jornadas.findLast(({ desde }) => desde <= data) ?? jornadas[0]!

export const planoDoDia = (jornadas: Jornada[], data: string): PlanoDoDia =>
  jornadaDoDia(jornadas, data).semana[diaDaSemana(data)]!

export const minutosDaSemana = (semana: PlanoDoDia[]): number =>
  semana.reduce((soma, plano) => soma + (plano.ativo ? plano.trabalho : 0), 0)

/** Minutos que se espera trabalhar no dia. */
export function metaDoDia(dia: DiaDePonto, plano: PlanoDoDia): number {
  const prevista = plano.ativo ? plano.trabalho : 0
  if (dia.tipo === 'atestado') return Math.min(prevista, minutosTrabalhados(dia))
  return dia.tipo === undefined || dia.tipo === 'falta' ? prevista : 0
}

/** Batidas esperadas no dia: sem almoço, só entrada e saída. */
export function etapasDoDia(dia: DiaDePonto, plano: PlanoDoDia): readonly Etapa[] {
  const semAlmoco = dia.almoco === undefined && (dia.saida !== undefined || plano.almoco === 0)
  return semAlmoco ? ['entrada', 'saida'] : ETAPAS
}

/** Primeira etapa ainda não registrada, ou null com a jornada encerrada. */
export function proximaEtapa(dia: DiaDePonto, plano: PlanoDoDia): Etapa | null {
  return etapasDoDia(dia, plano).find((etapa) => dia[etapa] === undefined) ?? null
}

export const pausaAberta = (dia: DiaDePonto) => dia.pausas?.find(({ fim }) => fim === undefined)

/** Está em um período de trabalho, com ou sem pausa. */
export const emTrabalho = (dia: DiaDePonto): boolean =>
  dia.entrada !== undefined &&
  dia.saida === undefined &&
  (dia.almoco === undefined || dia.volta !== undefined)

/** Períodos de trabalho já iniciados. O que está em andamento não tem fim. */
function periodos({ entrada, almoco, volta, saida }: DiaDePonto): [number, number | undefined][] {
  if (entrada === undefined) return []
  if (almoco === undefined) return [[entrada, saida]]
  return volta === undefined ? [[entrada, almoco]] : [[entrada, almoco], [volta, saida]]
}

/** Minutos de pausa entre dois horários. */
function minutosDePausa(dia: DiaDePonto, inicio: number, fim: number): number {
  return (dia.pausas ?? []).reduce(
    (soma, p) => soma + Math.max(0, Math.min(p.fim ?? fim, fim) - Math.max(p.inicio, inicio)),
    0,
  )
}

export const totalDePausas = (dia: DiaDePonto, agora = 0): number =>
  (dia.pausas ?? []).reduce((soma, p) => soma + Math.max(0, (p.fim ?? agora) - p.inicio), 0)

/** Com `agora`, conta também o período que ainda está em andamento. */
export function minutosTrabalhados(dia: DiaDePonto, agora?: number): number {
  return periodos(dia).reduce((soma, [inicio, fim = agora]) => {
    if (fim === undefined || fim <= inicio) return soma
    return soma + fim - inicio - minutosDePausa(dia, inicio, fim)
  }, 0)
}

/** Cada pausa fica dentro de um período de trabalho, sem se misturar com as outras. */
export function pausasValidas(dia: DiaDePonto): boolean {
  let anterior = 0
  return (dia.pausas ?? []).every(({ inicio, fim }, i, todas) => {
    const dentro = periodos(dia).some(([de, ate]) =>
      fim === undefined
        ? ate === undefined && inicio >= de && i === todas.length - 1
        : inicio >= de && fim > inicio && fim <= (ate ?? Infinity),
    )
    const ordenada = inicio >= anterior
    anterior = fim ?? inicio
    return dentro && ordenada
  })
}

/**
 * Horários do dia: os registrados e os previstos. A saída é a que fecha a meta, então compensa um
 * almoço mais cedo ou uma pausa. Sem meta, só há os registrados.
 */
export function preverHorarios(
  dia: DiaDePonto,
  plano: PlanoDoDia,
  agora?: number,
): Partial<Record<Etapa, number>> {
  const { entrada } = dia
  if (entrada === undefined) return {}
  // Quem trabalha em um feriado ou dia de folga não tem hora certa para sair.
  const meta = dia.tipo === undefined ? metaDoDia(dia, plano) : 0
  if (meta === 0) {
    return Object.fromEntries(ETAPAS.filter((e) => dia[e] !== undefined).map((e) => [e, dia[e]]))
  }

  const pausasDesde = (inicio: number, fim = Infinity) =>
    (dia.pausas ?? []).reduce(
      (soma, p) =>
        p.inicio >= inicio && p.inicio < fim ? soma + Math.max(0, (p.fim ?? agora ?? p.inicio) - p.inicio) : soma,
      0,
    )

  if (etapasDoDia(dia, plano).length === 2) {
    return { entrada, saida: dia.saida ?? entrada + meta + pausasDesde(entrada) }
  }
  const almoco = dia.almoco ?? entrada + Math.round(meta / 2) + pausasDesde(entrada)
  const volta = dia.volta ?? almoco + plano.almoco
  const manha = almoco - entrada - pausasDesde(entrada, almoco)
  const saida = dia.saida ?? volta + Math.max(0, meta - manha) + pausasDesde(volta)
  return { entrada, almoco, volta, saida }
}

/** Já tem tudo o que é preciso para calcular o saldo. */
export const diaCompleto = (dia: DiaDePonto): boolean =>
  dia.entrada === undefined ? dia.tipo !== undefined : dia.saida !== undefined

/** Só é possível bater o ponto depois do último horário registrado. */
export const depoisDeTudo = (dia: DiaDePonto, agora: number): boolean =>
  ETAPAS.every((e) => (dia[e] ?? -1) < agora) &&
  (dia.pausas ?? []).every((p) => (p.fim ?? p.inicio) < agora)

export interface Turno {
  /** Dia a que as batidas de agora pertencem. */
  data: string
  dia: DiaDePonto
  plano: PlanoDoDia
  /** Minutos desde a meia-noite de `data`; passa de 1440 em um turno que virou a noite. */
  minutos: number
}

/** Turno de agora: o de hoje ou, de madrugada, o de ontem que ainda não terminou. */
export function turnoAtual(
  { dias, jornadas }: { dias: Record<string, DiaDePonto>; jornadas: Jornada[] },
  agora: { dia: string; minutos: number },
): Turno {
  const montar = (data: string, minutos: number): Turno => ({
    data,
    dia: dias[data] ?? {},
    plano: planoDoDia(jornadas, data),
    minutos,
  })
  const hoje = montar(agora.dia, agora.minutos)
  const ontem = montar(somarDias(agora.dia, -1), agora.minutos + DIA)
  const { entrada, saida } = ontem.dia
  if (hoje.dia.entrada !== undefined || entrada === undefined || saida !== undefined) return hoje

  const prevista = preverHorarios(ontem.dia, ontem.plano, ontem.minutos).saida ?? entrada
  const limite = Math.min(entrada + DIA, Math.max(prevista + TOLERANCIA, MADRUGADA))
  return ontem.minutos < limite ? ontem : hoje
}
