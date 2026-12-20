import type { Agora } from '../../../../compartilhado/funcionalidades/useAgora'
import type { Agenda } from '../../dominio/tipos'
import type { AberturaTarefa } from '../componentes/TarefaDialog'

export interface PropsDaTela {
  agenda: Agenda
  agora: Agora
  /** Dia de referência, "AAAA-MM-DD". */
  dia: string
  aoAbrir: (abertura: AberturaTarefa) => void
}
