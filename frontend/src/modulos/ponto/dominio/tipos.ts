export const ETAPAS = ['entrada', 'almoco', 'volta', 'saida'] as const
export type Etapa = (typeof ETAPAS)[number]

export const TIPOS_DE_DIA = ['trabalho', 'folga', 'feriado', 'ferias', 'atestado', 'falta'] as const
export type TipoDeDia = (typeof TIPOS_DE_DIA)[number]

/** Intervalo fora do almoço, descontado do trabalho. Sem `fim`, ainda está em andamento. */
export interface Pausa {
  inicio: number
  fim?: number
}

/**
 * Registro de um dia, em minutos desde a meia-noite. Em um turno que passa da meia-noite, os horários
 * do dia seguinte continuam a conta: 01:00 vira 1500.
 */
export interface DiaDePonto extends Partial<Record<Etapa, number>> {
  pausas?: Pausa[]
  /** Ausente em um dia de trabalho comum. */
  tipo?: Exclude<TipoDeDia, 'trabalho'>
  observacao?: string
  /** Etapas digitadas no formulário, e não batidas na hora. */
  manuais?: Etapa[]
}

export interface PlanoDoDia {
  /** Falso em dia de folga: não há meta, e o que for trabalhado é hora extra. */
  ativo: boolean
  /** Horário habitual, usado no lembrete de entrada. */
  entrada: number
  trabalho: number
  /** Zero em um dia sem almoço. */
  almoco: number
}

export interface Jornada {
  /** Primeiro dia em que vale, "AAAA-MM-DD". */
  desde: string
  /** Um plano por dia da semana, de 0 (domingo) a 6 (sábado). */
  semana: PlanoDoDia[]
}

export interface PreferenciasAviso {
  naHora: boolean
  antes: boolean
  /** Lembra da entrada no horário habitual. */
  entrada: boolean
  /** Minutos do aviso antecipado. */
  antecedencia: number
  /** Minutos até lembrar de novo. */
  adiar: number
}

export interface Adiamento {
  chave: string
  ate: number
}

/** Horas que saíram do banco, por folga ou pagamento. */
export interface Compensacao {
  id: string
  data: string
  minutos: number
  tipo: 'compensada' | 'paga'
}

export interface Banco {
  /** Saldo de antes do primeiro registro. Pode ser negativo. */
  inicial: number
  compensacoes: Compensacao[]
}

export interface DadosPonto {
  /** Registros por dia, com chave "AAAA-MM-DD". */
  dias: Record<string, DiaDePonto>
  /** Da mais antiga para a mais nova. A primeira vale desde sempre. */
  jornadas: Jornada[]
  banco: Banco
  preferencias: PreferenciasAviso
  adiamento: Adiamento | null
  /** Ids dos avisos já mostrados, para não repetir ao recarregar a página. */
  avisosEnviados: string[]
}

export const INICIO = '1970-01-01'

const DIA_PADRAO: PlanoDoDia = { ativo: true, entrada: 8 * 60, trabalho: 8 * 60, almoco: 2 * 60 }

/** Segunda a sexta, 8h com 2h de almoço. */
export const SEMANA_PADRAO: PlanoDoDia[] = Array.from({ length: 7 }, (_, dia) => ({
  ...DIA_PADRAO,
  ativo: dia > 0 && dia < 6,
}))

/** Antes da jornada configurável, todo dia registrado tinha meta de 8h. */
export const SEMANA_ANTIGA: PlanoDoDia[] = Array.from({ length: 7 }, () => DIA_PADRAO)

export const DADOS_INICIAIS: DadosPonto = {
  dias: {},
  jornadas: [{ desde: INICIO, semana: SEMANA_PADRAO }],
  banco: { inicial: 0, compensacoes: [] },
  preferencias: { naHora: true, antes: true, entrada: false, antecedencia: 5, adiar: 5 },
  adiamento: null,
  avisosEnviados: [],
}
