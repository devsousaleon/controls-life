import { chaveDoDia, dataDaChave, somarDias, somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { dataNoMes } from './livro'
import type { Lancamento } from './tipos'

export type Visao = 'mensal' | 'anual' | 'livre'

/** Do primeiro ao último dia, os dois incluídos, em "AAAA-MM-DD". */
export interface Intervalo {
  inicio: string
  fim: string
}

export const intervaloDoMes = (mes: string): Intervalo => ({ inicio: `${mes}-01`, fim: dataNoMes(mes, 31) })

export const intervaloDoAno = (ano: string): Intervalo => ({ inicio: `${ano}-01-01`, fim: `${ano}-12-31` })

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

/** Os 12 meses que terminam hoje. */
export function ultimosDozeMeses(hoje: string): Intervalo {
  const data = dataDaChave(hoje)
  return { inicio: somarDias(chaveDoDia(new Date(data.getFullYear() - 1, data.getMonth(), data.getDate())), 1), fim: hoje }
}

/**
 * Período usado na comparação. Com o mês ou o ano em andamento, o anterior vai só até o mesmo
 * dia; comparar 10 dias com um mês inteiro sempre pareceria uma queda.
 */
export function intervaloAnterior(visao: Visao, { inicio, fim }: Intervalo, hoje: string): Intervalo {
  const emAndamento = hoje >= inicio && hoje < fim
  const dia = Number(hoje.slice(8))
  if (visao === 'mensal') {
    const mes = somarMeses(inicio.slice(0, 7), -1)
    return { inicio: `${mes}-01`, fim: dataNoMes(mes, emAndamento ? dia : 31) }
  }
  if (visao === 'anual') {
    const ano = Number(inicio.slice(0, 4)) - 1
    return {
      inicio: `${ano}-01-01`,
      fim: emAndamento ? dataNoMes(`${ano}-${hoje.slice(5, 7)}`, dia) : `${ano}-12-31`,
    }
  }
  const dias = diasNoIntervalo({ inicio, fim })
  return { inicio: somarDias(inicio, -dias), fim: somarDias(inicio, -1) }
}
