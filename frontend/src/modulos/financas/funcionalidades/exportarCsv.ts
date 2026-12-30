import { dataDaChave } from '../../../compartilhado/funcionalidades/tempo'
import { baixarArquivo } from '../../../compartilhado/infraestrutura/baixarArquivo'
import { formatarDecimal } from '../dominio/dinheiro'
import { valorComSinal } from '../dominio/resumo'
import type { Lancamento } from '../dominio/tipos'
import { NOMES_PAGAMENTO, NOMES_TIPO } from './textos'

/** Protege textos com separador ou aspas e impede que a planilha os leia como fórmula. */
function celula(texto: string): string {
  const seguro = /^[=+\-@]/.test(texto) ? `'${texto}` : texto
  return /[;"\r\n]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro
}

export function gerarCsv(lancamentos: Lancamento[]): string {
  const linhas = lancamentos.map((l) => [
    dataDaChave(l.data).toLocaleDateString('pt-BR'),
    NOMES_TIPO[l.tipo],
    celula(l.nome),
    celula(l.categoria),
    formatarDecimal(valorComSinal(l)),
    celula(l.observacao),
    NOMES_PAGAMENTO[l.pagamento],
  ])
  return [['Data', 'Tipo', 'Descrição', 'Categoria', 'Valor', 'Observação', 'Pagamento'], ...linhas]
    .map((colunas) => colunas.join(';'))
    .join('\r\n')
}

/** O BOM no início faz o Excel reconhecer os acentos. */
export const exportarCsv = (lancamentos: Lancamento[], periodo: string) =>
  baixarArquivo(`financas-${periodo}.csv`, `﻿${gerarCsv(lancamentos)}`, 'text/csv;charset=utf-8')
