import { diaValido, lerHorario } from '../../../compartilhado/funcionalidades/tempo'
import type { Agora } from '../../../compartilhado/funcionalidades/useAgora'
import { ETAPAS, type DiaDePonto, type Etapa } from '../dominio/tipos'

export interface FormularioDia {
  data: string
  horarios: Record<Etapa, string>
}

export type ErrosDia = Partial<Record<Etapa | 'data', string>>

export type ResultadoValidacao = { ok: true; dia: DiaDePonto } | { ok: false; erros: ErrosDia }

/** Valida o que foi digitado no formulário de registro. */
export function validarDia({ data, horarios }: FormularioDia, agora: Agora): ResultadoValidacao {
  const erros: ErrosDia = {}
  const dia: DiaDePonto = {}

  if (!diaValido(data)) erros.data = 'Informe uma data válida.'
  else if (data > agora.dia) erros.data = 'Escolha hoje ou um dia anterior.'

  const preenchidas = ETAPAS.map((etapa) => horarios[etapa] !== '')
  const ultimaPreenchida = preenchidas.lastIndexOf(true)
  let anterior = -1

  ETAPAS.forEach((etapa, i) => {
    const texto = horarios[etapa]
    if (texto === '') {
      if (i === 0) erros[etapa] = 'Informe o horário de entrada.'
      else if (i < ultimaPreenchida) erros[etapa] = 'Informe este horário também.'
      return
    }
    const minutos = lerHorario(texto)
    if (minutos === null) {
      erros[etapa] = 'Informe um horário válido.'
      return
    }
    if (minutos <= anterior) erros[etapa] = 'Precisa ser depois do horário anterior.'
    else if (data === agora.dia && minutos > agora.minutos) erros[etapa] = 'Esse horário ainda não chegou.'
    else dia[etapa] = minutos
    anterior = Math.max(anterior, minutos)
  })

  return Object.keys(erros).length ? { ok: false, erros } : { ok: true, dia }
}
