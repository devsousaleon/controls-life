import { diaValido, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import { ehHorario, ehObjeto, textos } from '../../../compartilhado/funcionalidades/tipos'
import { pausasValidas } from '../dominio/jornada'
import {
  DADOS_INICIAIS,
  ETAPAS,
  INICIO,
  SEMANA_ANTIGA,
  SEMANA_PADRAO,
  TIPOS_DE_DIA,
  type Banco,
  type Compensacao,
  type DadosPonto,
  type DiaDePonto,
  type Jornada,
  type Pausa,
  type PlanoDoDia,
} from '../dominio/tipos'

const DIA = 24 * 60

const ehInteiro = (v: unknown): v is number => Number.isSafeInteger(v)
/** Vai até o fim do dia seguinte, por causa dos turnos que passam da meia-noite. */
const ehMinutoDoTurno = (v: unknown): v is number => ehInteiro(v) && v >= 0 && v < 2 * DIA

function lerPausa(v: unknown): Pausa | null {
  if (!ehObjeto(v) || !ehMinutoDoTurno(v.inicio)) return null
  if (v.fim === undefined) return { inicio: v.inicio }
  return ehMinutoDoTurno(v.fim) ? { inicio: v.inicio, fim: v.fim } : null
}

function lerDia(valor: unknown): DiaDePonto | null {
  if (!ehObjeto(valor)) return null
  const dia: DiaDePonto = {}
  let anterior = -1
  for (const etapa of ETAPAS) {
    const horario = valor[etapa]
    if (horario === undefined) {
      if (etapa === 'entrada' || (etapa === 'volta' && dia.almoco !== undefined)) break
      continue
    }
    // Sem a ida para o almoço não há volta; o dia segue direto para a saída.
    if (etapa === 'volta' && dia.almoco === undefined) continue
    if (!ehMinutoDoTurno(horario) || horario <= anterior) return null
    dia[etapa] = anterior = horario
  }

  const { entrada = 0 } = dia
  if (entrada >= DIA || anterior - entrada >= DIA) return null

  const tipo = TIPOS_DE_DIA.find((t) => t === valor.tipo)
  if (valor.tipo !== undefined && !tipo) return null
  if (tipo && tipo !== 'trabalho') dia.tipo = tipo
  if (dia.entrada === undefined ? !dia.tipo : dia.tipo === 'falta') return null

  if (valor.pausas !== undefined) {
    if (!Array.isArray(valor.pausas)) return null
    const pausas = valor.pausas.map(lerPausa)
    if (!pausas.every((p) => p !== null)) return null
    if (pausas.length) dia.pausas = pausas
    if (!pausasValidas(dia)) return null
  }
  if (typeof valor.observacao === 'string' && valor.observacao) dia.observacao = valor.observacao
  const manuais = ETAPAS.filter((e) => dia[e] !== undefined && textos(valor.manuais).includes(e))
  if (manuais.length) dia.manuais = manuais
  return dia
}

function lerPlano(v: unknown): PlanoDoDia | null {
  if (!ehObjeto(v) || typeof v.ativo !== 'boolean') return null
  const { ativo, entrada, trabalho, almoco } = v
  if (!ehHorario(entrada) || !ehHorario(trabalho) || !ehHorario(almoco) || trabalho === 0) return null
  return { ativo, entrada, trabalho, almoco }
}

function lerJornada(v: unknown): Jornada | null {
  if (!ehObjeto(v) || typeof v.desde !== 'string' || !diaValido(v.desde)) return null
  if (!Array.isArray(v.semana) || v.semana.length !== 7) return null
  const semana = v.semana.map(lerPlano)
  return semana.every((p) => p !== null) ? { desde: v.desde, semana } : null
}

/**
 * Saves antigos não têm jornada. Os dias já registrados mantêm a meta de 8h que tinham, até no fim
 * de semana, e a jornada padrão começa no dia seguinte ao último.
 */
function lerJornadas(v: unknown, dias: DadosPonto['dias']): Jornada[] | null {
  if (v === undefined) {
    const ultimo = Object.keys(dias).sort().at(-1)
    if (!ultimo) return DADOS_INICIAIS.jornadas
    return [
      { desde: INICIO, semana: SEMANA_ANTIGA },
      { desde: somarDias(ultimo, 1), semana: SEMANA_PADRAO },
    ]
  }
  if (!Array.isArray(v) || v.length === 0) return null
  const jornadas = v.map(lerJornada)
  if (!jornadas.every((j) => j !== null)) return null
  return jornadas.sort((a, b) => a.desde.localeCompare(b.desde))
}

function lerCompensacao(v: unknown): Compensacao | null {
  if (!ehObjeto(v)) return null
  const { id, data, minutos, tipo } = v
  if (typeof id !== 'string' || typeof data !== 'string' || !diaValido(data)) return null
  if (!ehInteiro(minutos) || minutos <= 0 || (tipo !== 'compensada' && tipo !== 'paga')) return null
  return { id, data, minutos, tipo }
}

function lerBanco(v: unknown): Banco | null {
  if (v === undefined) return DADOS_INICIAIS.banco
  if (!ehObjeto(v) || !ehInteiro(v.inicial) || !Array.isArray(v.compensacoes)) return null
  const compensacoes = v.compensacoes.map(lerCompensacao)
  return compensacoes.every((c) => c !== null) ? { inicial: v.inicial, compensacoes } : null
}

function lerPreferencias(v: unknown): DadosPonto['preferencias'] {
  const p = ehObjeto(v) ? v : {}
  const padrao = DADOS_INICIAIS.preferencias
  const opcao = (chave: 'naHora' | 'antes' | 'entrada') => {
    const valor = p[chave]
    return typeof valor === 'boolean' ? valor : padrao[chave]
  }
  const minutos = (chave: 'antecedencia' | 'adiar') => {
    const valor = p[chave]
    return ehInteiro(valor) && valor > 0 && valor <= 60 ? valor : padrao[chave]
  }
  return {
    naHora: opcao('naHora'),
    antes: opcao('antes'),
    entrada: opcao('entrada'),
    antecedencia: minutos('antecedencia'),
    adiar: minutos('adiar'),
  }
}

/** Confere os dados lidos do armazenamento. Devolve null se algum registro estiver corrompido. */
export function validarDados(valor: unknown): DadosPonto | null {
  if (!ehObjeto(valor) || !ehObjeto(valor.dias)) return null

  const dias: DadosPonto['dias'] = {}
  for (const [data, registro] of Object.entries(valor.dias)) {
    const dia = lerDia(registro)
    if (!diaValido(data) || !dia) return null
    dias[data] = dia
  }
  const jornadas = lerJornadas(valor.jornadas, dias)
  const banco = lerBanco(valor.banco)
  if (!jornadas || !banco) return null

  const { adiamento: a, avisosEnviados: enviados } = valor
  return {
    dias,
    jornadas,
    banco,
    preferencias: lerPreferencias(valor.preferencias),
    adiamento:
      ehObjeto(a) && typeof a.chave === 'string' && typeof a.ate === 'number'
        ? { chave: a.chave, ate: a.ate }
        : null,
    avisosEnviados: textos(enviados),
  }
}
