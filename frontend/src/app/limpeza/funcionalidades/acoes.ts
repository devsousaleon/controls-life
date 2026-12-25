import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { removerCopias } from '../../../compartilhado/infraestrutura/copiasCorrompidas'
import { modulos } from '../../navegacao/modulos'
import { apagarTudo } from './apagarTudo'

/** Apaga os dados de todos os módulos e as cópias do que não pôde ser lido, com opção de desfazer. Devolve a mensagem de erro, ou null. */
export function apagarTodosOsDados(): string | null {
  try {
    const restaurarDados = apagarTudo(modulos)
    let restaurarCopias: () => void
    try {
      restaurarCopias = removerCopias()
    } catch (erro) {
      restaurarDados()
      throw erro
    }
    mostrarRetorno('Todos os dados foram apagados.', () => {
      restaurarDados()
      restaurarCopias()
    })
    return null
  } catch {
    return 'Não foi possível apagar os dados. Nada foi alterado.'
  }
}
