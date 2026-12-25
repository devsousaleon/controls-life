import { useEstadoDaTela } from '../../../compartilhado/funcionalidades/estadoDaTela'
import { FILTROS_INICIAIS, type Filtros } from '../dominio/filtros'

/** Filtros da lista de lançamentos. Continuam ao trocar de período e de módulo. */
export function useFiltros() {
  const [filtros, definir] = useEstadoDaTela<Filtros>('financas:filtros', FILTROS_INICIAIS)
  return {
    filtros,
    mudar: (mudanca: Partial<Filtros>) => definir({ ...filtros, ...mudanca }),
    /** Mantém a ordem e o alcance da busca, que não escondem nada. */
    limpar: () => definir({ ...FILTROS_INICIAIS, ordem: filtros.ordem, todoHistorico: filtros.todoHistorico }),
  }
}
