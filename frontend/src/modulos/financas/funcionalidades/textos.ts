import { dataDaChave } from '../../../compartilhado/funcionalidades/tempo'
import { diasNoIntervalo, type Intervalo, type Visao } from '../dominio/periodo'
import type { TipoLancamento } from '../dominio/tipos'

/** "10 de nov. a 9 de dez. de 2026" */
export function textoDoIntervalo({ inicio, fim }: Intervalo): string {
  const formatar = (dia: string, comAno: boolean) =>
    dataDaChave(dia).toLocaleDateString('pt-BR', {
      day: 'numeric',
      month: 'short',
      ...(comAno && { year: 'numeric' as const }),
    })
  if (inicio === fim) return formatar(fim, true)
  return `${formatar(inicio, inicio.slice(0, 4) !== fim.slice(0, 4))} a ${formatar(fim, true)}`
}

/** Nome do período de comparação, ex.: "em novembro, até o dia 25". */
export function nomeDoAnterior(visao: Visao, anterior: Intervalo, parcial: boolean): string {
  const fim = dataDaChave(anterior.fim)
  if (visao === 'mensal') {
    const mes = fim.toLocaleDateString('pt-BR', { month: 'long' })
    return `em ${mes}${parcial ? `, até o dia ${fim.getDate()}` : ''}`
  }
  if (visao === 'anual') {
    const dia = fim.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
    return `em ${fim.getFullYear()}${parcial ? `, até ${dia}` : ''}`
  }
  const dias = diasNoIntervalo(anterior)
  return dias === 1 ? 'no dia anterior' : `nos ${dias} dias anteriores`
}

/** Compara gastos com os do período anterior, em uma frase. */
export function textoDaComparacao(atual: number, anterior: number, nome: string): string {
  if (anterior === 0) return `Nenhum gasto registrado ${nome}`
  const variacao = Math.round(((atual - anterior) / anterior) * 100)
  if (variacao === 0) return `Praticamente o mesmo que ${nome}`
  return `${Math.abs(variacao)}% a ${variacao > 0 ? 'mais' : 'menos'} que ${nome}`
}

export const NOMES_TIPO: Record<TipoLancamento, string> = {
  gasto: 'Gasto',
  ganho: 'Ganho',
  investimento: 'Investimento',
  resgate: 'Resgate',
}

export const PERGUNTAS: Record<TipoLancamento, string> = {
  gasto: 'Com o que você gastou?',
  ganho: 'De onde veio?',
  investimento: 'Onde você guardou?',
  resgate: 'De onde você resgatou?',
}

export const EXPLICACOES: Partial<Record<TipoLancamento, string>> = {
  investimento: 'Sai do caixa e entra no total investido. Não conta como gasto.',
  resgate: 'Sai do total investido e volta para o caixa. Não conta como ganho.',
}
