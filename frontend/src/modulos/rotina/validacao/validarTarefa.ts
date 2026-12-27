import { diaValido, lerHorario, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import type { Cadencia, CamposTarefa, Subtarefa } from '../dominio/tipos'

export type FormaDeRepetir = 'nunca' | 'semanal' | Cadencia['tipo']

export interface FormularioTarefa {
  nome: string
  data: string
  inicio: string
  fim: string
  repetir: FormaDeRepetir
  diasSemana: number[]
  diaDoMes: string
  intervalo: string
  /** Último dia da repetição. Vazio: não termina. */
  ultimoDia: string
  categoriaId: string | null
  rotinaId: string | null
  lembrar: boolean
  notas: string
  subtarefas: Subtarefa[]
}

type CampoComErro = 'nome' | 'data' | 'inicio' | 'fim' | 'repetir' | 'ultimoDia' | 'notas'
export type ErrosTarefa = Partial<Record<CampoComErro, string>>

export type ResultadoTarefa = { ok: true; campos: CamposTarefa } | { ok: false; erros: ErrosTarefa }

export const TAMANHO_NOME = 80
const TAMANHO_NOTAS = 2000
export const INTERVALO_MAXIMO = 365

function lerInteiro(texto: string, minimo: number, maximo: number): number | null {
  const numero = /^\d{1,4}$/.test(texto.trim()) ? Number(texto) : NaN
  return numero >= minimo && numero <= maximo ? numero : null
}

/** Valida o que foi digitado no formulário de tarefa. */
export function validarTarefa(formulario: FormularioTarefa): ResultadoTarefa {
  const { repetir, data, ultimoDia, categoriaId, rotinaId, lembrar } = formulario
  const erros: ErrosTarefa = {}
  const nome = formulario.nome.trim()
  const notas = formulario.notas.trim()
  const inicio = lerHorario(formulario.inicio)
  const fim = lerHorario(formulario.fim)

  if (!nome) erros.nome = 'Informe o nome da tarefa.'
  else if (nome.length > TAMANHO_NOME) erros.nome = `Use até ${TAMANHO_NOME} caracteres.`

  if (!diaValido(data)) erros.data = 'Informe uma data válida.'

  if (formulario.inicio && inicio === null) erros.inicio = 'Informe um horário válido.'
  else if (formulario.fim && !formulario.inicio) erros.inicio = 'Informe também o início.'

  if (formulario.fim && fim === null) erros.fim = 'Informe um horário válido.'
  else if (inicio !== null && fim !== null && fim <= inicio) erros.fim = 'Precisa ser depois do início.'

  let cadencia: Cadencia | null = null
  if (repetir === 'semanal' && formulario.diasSemana.length === 0) {
    erros.repetir = 'Escolha pelo menos um dia.'
  } else if (repetir === 'mensal') {
    const dia = lerInteiro(formulario.diaDoMes, 1, 31)
    if (dia === null) erros.repetir = 'Informe um dia de 1 a 31.'
    else cadencia = { tipo: 'mensal', dia }
  } else if (repetir === 'intervalo') {
    const dias = lerInteiro(formulario.intervalo, 1, INTERVALO_MAXIMO)
    if (dias === null) erros.repetir = `Informe de 1 a ${INTERVALO_MAXIMO} dias.`
    else cadencia = { tipo: 'intervalo', dias }
  }

  const termina = repetir !== 'nunca' && ultimoDia !== ''
  if (termina && !diaValido(ultimoDia)) erros.ultimoDia = 'Informe uma data válida.'
  else if (termina && ultimoDia < data) erros.ultimoDia = 'Precisa ser no começo da repetição ou depois.'

  if (notas.length > TAMANHO_NOTAS) erros.notas = `Use até ${TAMANHO_NOTAS} caracteres.`

  if (Object.keys(erros).length) return { ok: false, erros }
  return {
    ok: true,
    campos: {
      nome,
      data,
      inicio,
      fim,
      diasSemana: repetir === 'semanal' ? [...formulario.diasSemana].sort() : [],
      cadencia,
      ate: termina ? somarDias(ultimoDia, 1) : null,
      categoriaId,
      rotinaId,
      lembrar,
      notas,
      subtarefas: formulario.subtarefas
        .map((s) => ({ ...s, nome: s.nome.trim().slice(0, TAMANHO_NOME) }))
        .filter((s) => s.nome),
    },
  }
}
