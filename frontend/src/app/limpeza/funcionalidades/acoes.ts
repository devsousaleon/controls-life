import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { modulos } from '../../navegacao/modulos'
import { apagarTudo } from './apagarTudo'

/** Apaga os dados de todos os módulos, com opção de desfazer. Devolve a mensagem de erro, ou null. */
export function apagarTodosOsDados(): string | null {
  try {
    mostrarRetorno('Todos os dados foram apagados.', apagarTudo(modulos))
    return null
  } catch {
    return 'Não foi possível apagar os dados. Nada foi alterado.'
  }
}
