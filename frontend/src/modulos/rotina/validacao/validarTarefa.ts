import { diaValido, lerHorario } from '../../../compartilhado/funcionalidades/tempo'
import type { CamposTarefa } from '../dominio/tipos'

export interface FormularioTarefa {
  nome: string
  data: string
  inicio: string
  fim: string
  diasSemana: number[]
}

export type ErrosTarefa = Partial<Record<'nome' | 'data' | 'inicio' | 'fim', string>>

export type ResultadoTarefa = { ok: true; campos: CamposTarefa } | { ok: false; erros: ErrosTarefa }

export const TAMANHO_NOME = 80

/** Valida o que foi digitado no formulário de tarefa. */
export function validarTarefa(formulario: FormularioTarefa): ResultadoTarefa {
  const erros: ErrosTarefa = {}
  const nome = formulario.nome.trim()
  const inicio = lerHorario(formulario.inicio)
  const fim = lerHorario(formulario.fim)

  if (!nome) erros.nome = 'Informe o nome da tarefa.'
  else if (nome.length > TAMANHO_NOME) erros.nome = `Use até ${TAMANHO_NOME} caracteres.`

  if (!diaValido(formulario.data)) erros.data = 'Informe uma data válida.'

  if (formulario.inicio && inicio === null) erros.inicio = 'Informe um horário válido.'
  else if (formulario.fim && !formulario.inicio) erros.inicio = 'Informe também o início.'

  if (formulario.fim && fim === null) erros.fim = 'Informe um horário válido.'
  else if (inicio !== null && fim !== null && fim <= inicio) erros.fim = 'Precisa ser depois do início.'

  if (Object.keys(erros).length) return { ok: false, erros }
  const diasSemana = [...formulario.diasSemana].sort()
  return { ok: true, campos: { nome, data: formulario.data, inicio, fim, diasSemana } }
}
