import { diaCompleto, META_DIARIA, minutosTrabalhados } from './jornada'
import type { DiaDePonto } from './tipos'

export interface LinhaHistorico {
  data: string
  dia: DiaDePonto
  total: number
  /** Diferença para a meta; null enquanto o dia não tem as quatro batidas. */
  saldo: number | null
}

/** Registros de um mês ("AAAA-MM"), do mais antigo ao mais recente. */
export function listarMes(
  dias: Record<string, DiaDePonto>,
  mes: string,
  hoje: { dia: string; minutos: number },
): LinhaHistorico[] {
  return Object.entries(dias)
    .filter(([data]) => data.startsWith(`${mes}-`))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, dia]) => {
      const total = minutosTrabalhados(dia, data === hoje.dia ? hoje.minutos : undefined)
      return { data, dia, total, saldo: diaCompleto(dia) ? total - META_DIARIA : null }
    })
}

/** Saldo e média consideram apenas dias completos. */
export function resumir(linhas: LinhaHistorico[]) {
  const completos = linhas.filter((l) => l.saldo !== null)
  const somar = (itens: LinhaHistorico[]) => itens.reduce((soma, l) => soma + l.total, 0)
  return {
    total: somar(linhas),
    diasCompletos: completos.length,
    saldo: somar(completos) - completos.length * META_DIARIA,
    media: completos.length ? Math.round(somar(completos) / completos.length) : null,
  }
}
