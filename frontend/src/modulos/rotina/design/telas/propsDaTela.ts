import type { Agora } from '../../../../compartilhado/funcionalidades/useAgora'
import type { DadosRotina } from '../../dominio/tipos'
import type { AberturaTarefa } from '../componentes/TarefaDialog'

export interface PropsDaTela {
  agenda: DadosRotina
  agora: Agora
  /** Dia de referência, "AAAA-MM-DD". */
  dia: string
  aoAbrir: (abertura: AberturaTarefa) => void
}
