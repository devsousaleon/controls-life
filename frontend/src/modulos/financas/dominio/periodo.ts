import { dataDaChave, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import { dataNoMes } from './livro'
import type { Lancamento } from './tipos'

export type Visao = 'mensal' | 'anual' | 'periodo'

/** Do primeiro ao último dia, os dois incluídos, em "AAAA-MM-DD". */
export interface Intervalo {
  inicio: string
  fim: string
}

export const intervaloDoMes = (mes: string): Intervalo => ({ inicio: `${mes}-01`, fim: dataNoMes(mes, 31) })

/** Lançamentos do intervalo, do mais recente ao mais antigo. */
export const lancamentosEntre = (lancamentos: Lancamento[], { inicio, fim }: Intervalo): Lancamento[] =>
  lancamentos
    .filter(({ data }) => data >= inicio && data <= fim)
    .sort((a, b) => b.data.localeCompare(a.data))

export const diasNoIntervalo = ({ inicio, fim }: Intervalo): number =>
  Math.round((dataDaChave(fim).getTime() - dataDaChave(inicio).getTime()) / 86_400_000) + 1

/** Avança ou volta um intervalo pelo próprio tamanho, sem passar de hoje. */
export function moverIntervalo(intervalo: Intervalo, sentido: 1 | -1, hoje: string): Intervalo {
  const dias = diasNoIntervalo(intervalo)
  const fim = somarDias(intervalo.fim, dias * sentido)
  const limitado = fim > hoje ? hoje : fim
  return { inicio: somarDias(limitado, 1 - dias), fim: limitado }
}

/** Últimos N dias, com hoje. */
export const ultimosDias = (dias: number, hoje: string): Intervalo => ({ inicio: somarDias(hoje, 1 - dias), fim: hoje })

export const diasDoMes = (mes: string): string[] =>
  Array.from({ length: Number(intervaloDoMes(mes).fim.slice(8)) }, (_, i) => dataNoMes(mes, i + 1))

/**
 * Dia vizinho ao escolhido, ou null se não houver. Sem dia escolhido, voltar começa em ontem no
 * mês atual e no último dia nos outros; avançar começa no primeiro dia.
 */
export function diaVizinho(dia: string | null, mes: string, sentido: 1 | -1, hoje: string): string | null {
  const noMesAtual = mes === hoje.slice(0, 7)
  const semDia = sentido === 1 ? (noMesAtual ? null : `${mes}-01`) : noMesAtual ? somarDias(hoje, -1) : intervaloDoMes(mes).fim
  const vizinho = dia ? somarDias(dia, sentido) : semDia
  return vizinho && vizinho <= hoje ? vizinho : null
}
