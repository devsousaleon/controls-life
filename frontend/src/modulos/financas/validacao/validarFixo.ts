import { validarLancamento, type FormularioLancamento } from './validarLancamento'
import type { CamposFixo } from '../dominio/tipos'

export type FormularioFixo = Omit<FormularioLancamento, 'data'> & { dia: string }

export type ErrosFixo = Partial<Record<keyof FormularioFixo, string>>

export type ResultadoFixo = { ok: true; campos: CamposFixo } | { ok: false; erros: ErrosFixo }

/** Valida a edição de um lançamento fixo. Segue as regras do lançamento comum, com dia no lugar da data. */
export function validarFixo(form: FormularioFixo, hoje: string, categorias: readonly string[]): ResultadoFixo {
  const { dia: texto, ...resto } = form
  const resultado = validarLancamento({ ...resto, data: hoje }, hoje, categorias)
  const dia = /^\d{1,2}$/.test(texto.trim()) ? Number(texto) : 0
  const erroDoDia = dia >= 1 && dia <= 31 ? {} : { dia: 'Informe um dia de 1 a 31.' }
  if (!resultado.ok) {
    const { data: _, ...erros } = resultado.erros
    return { ok: false, erros: { ...erros, ...erroDoDia } }
  }
  if (erroDoDia.dia) return { ok: false, erros: erroDoDia }
  const { data: _, ...campos } = resultado.campos
  return { ok: true, campos: { ...campos, dia } }
}
