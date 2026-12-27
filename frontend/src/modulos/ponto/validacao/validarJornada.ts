import { diaValido, lerHorario } from '../../../compartilhado/funcionalidades/tempo'
import { INICIO, type Jornada } from '../dominio/tipos'
import { lerSaldo } from './lerSaldo'

export interface FormularioPlano {
  ativo: boolean
  entrada: string
  /** Durações, como "8h" ou "7h30". */
  trabalho: string
  almoco: string
}

export type ResultadoJornada = { ok: true; jornada: Jornada } | { ok: false; erro: string }

/** Valida a semana digitada. Dias de folga guardam os horários para quando voltarem a valer. */
export function validarJornada(desde: string, planos: FormularioPlano[]): ResultadoJornada {
  if (!diaValido(desde) || desde < INICIO) return { ok: false, erro: 'Informe uma data válida.' }
  const semana: Jornada['semana'] = []
  for (const { ativo, ...textos } of planos) {
    const entrada = lerHorario(textos.entrada)
    const trabalho = lerSaldo(textos.trabalho)
    const almoco = lerSaldo(textos.almoco)
    if (entrada === null || trabalho === null || almoco === null) {
      return { ok: false, erro: 'Preencha cada dia com um horário de entrada e durações como 8h ou 7h30.' }
    }
    if (trabalho <= 0) return { ok: false, erro: 'O tempo de trabalho precisa ser maior que zero.' }
    if (almoco < 0) return { ok: false, erro: 'O almoço não pode ser negativo.' }
    if (trabalho + almoco >= 24 * 60) return { ok: false, erro: 'Trabalho e almoço precisam caber em 24 horas.' }
    semana.push({ ativo, entrada, trabalho, almoco })
  }
  return { ok: true, jornada: { desde, semana } }
}
