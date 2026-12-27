import { semanaDoDia, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import { diaCompleto, metaDoDia, minutosTrabalhados, planoDoDia } from './jornada'
import type { Banco, DiaDePonto, Jornada } from './tipos'

interface Registros {
  dias: Record<string, DiaDePonto>
  jornadas: Jornada[]
}

/** Dia e minuto do turno de agora. */
interface Momento {
  dia: string
  minutos: number
}

export interface LinhaHistorico {
  data: string
  dia: DiaDePonto
  meta: number
  total: number
  /** Diferença para a meta; null enquanto faltam batidas. */
  saldo: number | null
}

function montarLinha(data: string, dia: DiaDePonto, jornadas: Jornada[], hoje?: Momento): LinhaHistorico {
  const total = minutosTrabalhados(dia, data === hoje?.dia ? hoje.minutos : undefined)
  const meta = metaDoDia(dia, planoDoDia(jornadas, data))
  return { data, dia, meta, total, saldo: diaCompleto(dia) ? total - meta : null }
}

/** Registros de um mês ("AAAA-MM"), do mais antigo ao mais recente. */
export function listarMes({ dias, jornadas }: Registros, mes: string, hoje: Momento): LinhaHistorico[] {
  return Object.entries(dias)
    .filter(([data]) => data.startsWith(`${mes}-`))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, dia]) => montarLinha(data, dia, jornadas, hoje))
}

const somar = (valores: number[]) => valores.reduce((soma, valor) => soma + valor, 0)

/** O saldo considera só dias completos; a média, só os que tiveram trabalho. */
export function resumir(linhas: LinhaHistorico[]) {
  const trabalhados = linhas.filter((l) => l.saldo !== null && l.dia.entrada !== undefined)
  return {
    total: somar(linhas.map((l) => l.total)),
    diasCompletos: trabalhados.length,
    saldo: somar(linhas.map((l) => l.saldo ?? 0)),
    media: trabalhados.length
      ? Math.round(somar(trabalhados.map((l) => l.total)) / trabalhados.length)
      : null,
  }
}

/** Banco de horas até o fim do mês, separado pelo que mudou nele. */
export function calcularBanco({ dias, jornadas, banco }: Registros & { banco: Banco }, mes: string) {
  const saldos = Object.entries(dias).map(([data, dia]) => ({
    mes: data.slice(0, 7),
    minutos: montarLinha(data, dia, jornadas).saldo ?? 0,
  }))
  const saidas = banco.compensacoes.map(({ data, minutos }) => ({ mes: data.slice(0, 7), minutos }))
  const antes = (itens: typeof saldos) => somar(itens.filter((i) => i.mes < mes).map((i) => i.minutos))
  const doMes = (itens: typeof saldos) => somar(itens.filter((i) => i.mes === mes).map((i) => i.minutos))

  const anterior = banco.inicial + antes(saldos) - antes(saidas)
  const saldo = doMes(saldos)
  const compensado = doMes(saidas)
  return { anterior, saldo, compensado, total: anterior + saldo - compensado }
}

/** Semana do dia, de segunda a domingo. Fim de semana sem meta nem registro fica de fora. */
export function resumirSemana({ dias, jornadas }: Registros, hoje: Momento) {
  const linhas = semanaDoDia(hoje.dia)
    .map((data) => montarLinha(data, dias[data] ?? {}, jornadas, hoje))
    .filter(({ data, meta }, i) => i < 5 || meta > 0 || dias[data])
  return { linhas, meta: somar(linhas.map((l) => l.meta)), total: somar(linhas.map((l) => l.total)) }
}

const DIAS_PARA_CORRIGIR = 30

/** Dias recentes que ficaram sem saída, do mais novo ao mais antigo. */
export function diasSemSaida(dias: Record<string, DiaDePonto>, hoje: string): string[] {
  const limite = somarDias(hoje, -DIAS_PARA_CORRIGIR)
  return Object.keys(dias)
    .filter((data) => data < hoje && data >= limite && !diaCompleto(dias[data]!))
    .sort()
    .reverse()
}
