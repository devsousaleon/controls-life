import type { DadosDoModulo } from '../../../compartilhado/funcionalidades/dadosDoModulo'
import { ehObjeto } from '../../../compartilhado/funcionalidades/tipos'

import { APP, VERSAO } from '../../../compartilhado/infraestrutura/formatoArquivo'

export { APP, VERSAO }

export interface ModuloComDados {
  id: string
  nome: string
  dados: DadosDoModulo
}

export interface BackupLido {
  criadoEm: Date
  /** Módulos presentes no arquivo, já conferidos. */
  itens: { id: string; aplicar: () => void; descricao: string }[]
}

export type ResultadoBackup = { ok: true; backup: BackupLido } | { ok: false; erro: string }

const falha = (erro: string): ResultadoBackup => ({ ok: false, erro })

/** Confere o arquivo inteiro antes de qualquer mudança. Um módulo inválido recusa tudo. */
export function validarBackup(texto: string, modulos: readonly ModuloComDados[]): ResultadoBackup {
  let valor: unknown
  try {
    valor = JSON.parse(texto)
  } catch {
    return falha('Este arquivo não é um JSON válido. Escolha o arquivo salvo pelo Controls Life.')
  }

  if (!ehObjeto(valor) || valor.app !== APP || !ehObjeto(valor.modulos)) {
    return falha('Este arquivo não é um backup do Controls Life.')
  }
  if (typeof valor.versao !== 'number') return falha('Este backup não informa a versão.')
  if (valor.versao > VERSAO) {
    return falha('Este backup foi feito por uma versão mais nova do sistema.')
  }
  const criadoEm = new Date(typeof valor.criadoEm === 'string' ? valor.criadoEm : '')
  if (Number.isNaN(criadoEm.getTime())) return falha('Este backup não tem uma data válida.')

  const itens: BackupLido['itens'] = []
  for (const { id, nome, dados } of modulos) {
    if (!Object.hasOwn(valor.modulos, id)) continue
    const aplicar = dados.preparar(valor.modulos[id])
    if (!aplicar) return falha(`Os dados de ${nome} neste arquivo estão danificados. Nada foi alterado.`)
    itens.push({ id, aplicar, descricao: dados.descrever(valor.modulos[id]) })
  }
  return itens.length ? { ok: true, backup: { criadoEm, itens } } : falha('Este backup está vazio.')
}
