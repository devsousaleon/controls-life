import { somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { dataNoMes } from './livro'
import { resumir, saldosAtuais } from './resumo'
import type { LancamentoFixo, Livro } from './tipos'

export interface ContaPrevista {
  fixo: LancamentoFixo
  data: string
}

/** Lançamentos fixos que ainda vão cair até o fim do mês atual, por ordem de data. */
export function proximasDoMes({ fixos }: Livro, hoje: string): ContaPrevista[] {
  const mes = hoje.slice(0, 7)
  return fixos
    .filter((fixo) => somarMeses(fixo.ultimoMes, 1) <= mes)
    .map((fixo) => ({ fixo, data: dataNoMes(mes, fixo.dia) }))
    .filter(({ data }) => data > hoje)
    .sort((a, b) => a.data.localeCompare(b.data))
}

/** Caixa depois que os fixos previstos caírem. */
export const caixaPrevisto = (livro: Livro, previstas: ContaPrevista[]): number =>
  saldosAtuais(livro).caixa + resumir(previstas.map((p) => p.fixo)).sobra

export interface PatrimonioMes {
  mes: string
  /** null antes do primeiro lançamento e nos meses que ainda não chegaram. */
  caixa: number | null
  investido: number | null
  total: number | null
}

/** Caixa e investido no fim de cada mês do ano; no mês atual, até hoje. */
export function patrimonioPorMes(livro: Livro, ano: string, hoje: string): PatrimonioMes[] {
  const primeiro = livro.lancamentos.reduce((menor, { data }) => (data < menor ? data : menor), hoje).slice(0, 7)
  return Array.from({ length: 12 }, (_, i) => {
    const mes = `${ano}-${String(i + 1).padStart(2, '0')}`
    if (mes < primeiro || mes > hoje.slice(0, 7)) return { mes, caixa: null, investido: null, total: null }
    const { caixa, investido } = saldosAtuais({
      ...livro,
      lancamentos: livro.lancamentos.filter((l) => l.data.slice(0, 7) <= mes),
    })
    return { mes, caixa, investido, total: caixa + investido }
  })
}
