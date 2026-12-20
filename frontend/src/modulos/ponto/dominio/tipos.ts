export const ETAPAS = ['entrada', 'almoco', 'volta', 'saida'] as const
export type Etapa = (typeof ETAPAS)[number]

/** Horários registrados em um dia, em minutos desde a meia-noite. */
export type DiaDePonto = Partial<Record<Etapa, number>>

export interface PreferenciasAviso {
  naHora: boolean
  antes: boolean
}

export interface Adiamento {
  chave: string
  ate: number
}

export interface DadosPonto {
  /** Registros por dia, com chave "AAAA-MM-DD". */
  dias: Record<string, DiaDePonto>
  preferencias: PreferenciasAviso
  adiamento: Adiamento | null
  /** Ids dos avisos já mostrados, para não repetir ao recarregar a página. */
  avisosEnviados: string[]
}

export const DADOS_INICIAIS: DadosPonto = {
  dias: {},
  preferencias: { naHora: true, antes: true },
  adiamento: null,
  avisosEnviados: [],
}
