import { diaValido, lerHorario, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import type { Agora } from '../../../compartilhado/funcionalidades/useAgora'
import { pausasValidas } from '../dominio/jornada'
import { ETAPAS, type DiaDePonto, type Etapa, type Pausa, type TipoDeDia } from '../dominio/tipos'

const DIA = 24 * 60

export interface FormularioDia {
  data: string
  tipo: TipoDeDia
  horarios: Record<Etapa, string>
  pausas: { inicio: string; fim: string }[]
  /** Horários menores que a entrada são do dia seguinte. */
  viraNoite: boolean
  observacao: string
}

export type ErrosDia = Partial<Record<Etapa | 'data' | 'pausas', string>>

export type ResultadoValidacao = { ok: true; dia: DiaDePonto } | { ok: false; erros: ErrosDia }

/** Minutos de agora contados a partir da meia-noite do dia do formulário. */
function limiteDoDia(data: string, agora: Agora): number {
  if (data === agora.dia) return agora.minutos
  return somarDias(data, 1) === agora.dia ? agora.minutos + DIA : Infinity
}

/** Valida o que foi digitado no formulário. `anterior` é o registro que está sendo corrigido. */
export function validarDia(
  { data, tipo, horarios, pausas, viraNoite, observacao }: FormularioDia,
  agora: Agora,
  anterior: DiaDePonto = {},
): ResultadoValidacao {
  const erros: ErrosDia = {}
  const dia: DiaDePonto = {}
  const observado = observacao.trim()
  if (tipo !== 'trabalho') dia.tipo = tipo
  if (observado) dia.observacao = observado

  const temHorario = tipo !== 'falta' && ETAPAS.some((e) => horarios[e] !== '')
  const futuroPermitido = tipo !== 'trabalho' && tipo !== 'falta' && !temHorario
  if (!diaValido(data)) erros.data = 'Informe uma data válida.'
  else if (data > agora.dia && !futuroPermitido) erros.data = 'Escolha hoje ou um dia anterior.'

  // Um dia que não é de trabalho pode ficar sem nenhum horário.
  if (tipo === 'trabalho' || temHorario) {
    const limite = diaValido(data) ? limiteDoDia(data, agora) : Infinity
    let ultimo = -1

    for (const etapa of ETAPAS) {
      const texto = horarios[etapa]
      if (texto === '') {
        if (etapa === 'entrada') erros.entrada = 'Informe o horário de entrada.'
        if (etapa === 'almoco' && horarios.volta) erros.almoco = 'Informe este horário também.'
        if (etapa === 'volta' && horarios.almoco && horarios.saida) erros.volta = 'Informe este horário também.'
        continue
      }
      let minutos = lerHorario(texto)
      if (minutos === null) {
        erros[etapa] = 'Informe um horário válido.'
        continue
      }
      if (viraNoite && minutos <= ultimo) minutos += DIA
      if (minutos <= ultimo) erros[etapa] = 'Precisa ser depois do horário anterior.'
      else if (minutos > limite) erros[etapa] = 'Esse horário ainda não chegou.'
      else dia[etapa] = minutos
      ultimo = Math.max(ultimo, minutos)
    }

    const { entrada } = dia
    if (!erros.saida && entrada !== undefined && ultimo - entrada >= DIA) {
      erros.saida = 'O turno precisa ter menos de 24 horas.'
    }

    const lerPausa = (texto: string) => {
      const minutos = lerHorario(texto)
      return minutos !== null && viraNoite && minutos < (entrada ?? 0) ? minutos + DIA : minutos
    }
    const lidas: Pausa[] = []
    pausas.forEach(({ inicio, fim }, i) => {
      if (inicio === '' && fim === '') return
      const de = lerPausa(inicio)
      const ate = lerPausa(fim)
      const emAndamento = fim === '' && i === pausas.length - 1 && limite !== Infinity
      if (de === null || (ate === null && !emAndamento)) erros.pausas = 'Informe o início e o fim de cada pausa.'
      else if (Math.max(de, ate ?? 0) > limite) erros.pausas = 'Esse horário ainda não chegou.'
      else lidas.push(ate === null ? { inicio: de } : { inicio: de, fim: ate })
    })
    lidas.sort((a, b) => a.inicio - b.inicio)
    if (lidas.length) dia.pausas = lidas
    if (Object.keys(erros).length === 0 && !pausasValidas(dia)) {
      erros.pausas = 'As pausas precisam ficar dentro do horário de trabalho, sem se misturar.'
    }

    const manuais = ETAPAS.filter(
      (e) => dia[e] !== undefined && (dia[e] !== anterior[e] || anterior.manuais?.includes(e)),
    )
    if (manuais.length) dia.manuais = manuais
  }

  return Object.keys(erros).length ? { ok: false, erros } : { ok: true, dia }
}
