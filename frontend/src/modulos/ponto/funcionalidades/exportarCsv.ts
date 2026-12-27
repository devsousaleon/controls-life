import {
  dataDaChave,
  formatarDuracao,
  formatarHorario,
  formatarSaldo,
} from '../../../compartilhado/funcionalidades/tempo'
import { baixarArquivo } from '../../../compartilhado/infraestrutura/baixarArquivo'
import type { LinhaHistorico } from '../dominio/resumo'
import { ETAPAS } from '../dominio/tipos'
import { NOMES, NOMES_DOS_TIPOS, textoDasPausas } from './textos'

/** Texto livre vai entre aspas, e o que o Excel leria como fórmula ganha um apóstrofo. */
const textoCsv = (texto: string) =>
  texto && `"${(/^[=+\-@\t]/.test(texto) ? `'${texto}` : texto).replaceAll('"', '""')}"`

export function gerarCsv(linhas: LinhaHistorico[]): string {
  const cabecalho = ['Data', 'Tipo', ...ETAPAS.map((e) => NOMES[e]), 'Pausas', 'Total', 'Saldo', 'Observação']
  const corpo = linhas.map(({ data, dia, total, saldo }) => [
    dataDaChave(data).toLocaleDateString('pt-BR'),
    NOMES_DOS_TIPOS[dia.tipo ?? 'trabalho'],
    ...ETAPAS.map((e) => (dia[e] === undefined ? '' : formatarHorario(dia[e]))),
    textoDasPausas(dia),
    formatarDuracao(total),
    saldo === null ? 'Incompleto' : formatarSaldo(saldo).replace('−', '-'),
    textoCsv(dia.observacao ?? ''),
  ])
  return [cabecalho, ...corpo].map((colunas) => colunas.join(';')).join('\r\n')
}

/** O BOM no início faz o Excel reconhecer os acentos. */
export const exportarCsv = (linhas: LinhaHistorico[], mes: string) =>
  baixarArquivo(`ponto-${mes}.csv`, `\uFEFF${gerarCsv(linhas)}`, 'text/csv;charset=utf-8')
