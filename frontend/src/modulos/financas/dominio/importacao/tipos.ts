import type { CamposLancamento, Pagamento } from '../tipos'

/** De onde veio o movimento: extrato da conta ou fatura do cartão. */
export type Origem = Pagamento

/** Uma linha lida do arquivo do banco, antes de virar lançamento. */
export interface Movimento {
  /** "AAAA-MM-DD" */
  data: string
  descricao: string
  /** Centavos. Positivo entra no caixa (ou é crédito na fatura); negativo sai. */
  valor: number
  origem: Origem
  /** Identificador dado pelo banco (OFX e CSV da conta), quando existe. */
  idExterno?: string
  /** A outra ponta é o próprio titular, em outra conta (só detectado no PDF do extrato). */
  entreContas?: boolean
}

/** Quanto o banco diz que havia na conta no fim de um dia. */
export interface SaldoDoBanco {
  /** Centavos, negativo se a conta estava devendo. */
  valor: number
  data: string
}

export interface Leitura {
  origem: Origem
  movimentos: Movimento[]
  /** Só no extrato, e nem todo arquivo traz. */
  saldo?: SaldoDoBanco
}

/** Uma linha da revisão: o lançamento sugerido e se deve ser importado. */
export interface ItemImportacao {
  /** Fixo para o mesmo movimento, então importar o arquivo de novo não duplica. */
  id: string
  campos: CamposLancamento
  incluir: boolean
  /** Por que veio desmarcado ou merece atenção. */
  aviso: string | null
}

export const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
