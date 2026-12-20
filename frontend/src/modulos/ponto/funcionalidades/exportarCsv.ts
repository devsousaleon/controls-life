import {
  dataDaChave,
  formatarDuracao,
  formatarHorario,
  formatarSaldo,
} from '../../../compartilhado/funcionalidades/tempo'
import { baixarArquivo } from '../../../compartilhado/infraestrutura/baixarArquivo'
import type { LinhaHistorico } from '../dominio/resumo'
import { ETAPAS } from '../dominio/tipos'
import { NOMES } from './textos'

export function gerarCsv(linhas: LinhaHistorico[]): string {
  const cabecalho = ['Data', ...ETAPAS.map((e) => NOMES[e]), 'Total', 'Saldo']
  const corpo = linhas.map(({ data, dia, total, saldo }) => [
    dataDaChave(data).toLocaleDateString('pt-BR'),
    ...ETAPAS.map((e) => (dia[e] === undefined ? '' : formatarHorario(dia[e]))),
    formatarDuracao(total),
    saldo === null ? 'Incompleto' : formatarSaldo(saldo).replace('−', '-'),
  ])
  return [cabecalho, ...corpo].map((colunas) => colunas.join(';')).join('\r\n')
}

/** O BOM no início faz o Excel reconhecer os acentos. */
export const exportarCsv = (linhas: LinhaHistorico[], mes: string) =>
  baixarArquivo(`ponto-${mes}.csv`, `﻿${gerarCsv(linhas)}`, 'text/csv;charset=utf-8')
