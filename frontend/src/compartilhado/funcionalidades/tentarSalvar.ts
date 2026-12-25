import { ErroAoSalvar } from './criarStore'
import { mostrarRetorno } from './retorno'

/** Executa uma gravação. Se não der certo, avisa a pessoa e devolve false. */
export function tentarSalvar(gravar: () => void): boolean {
  try {
    gravar()
    return true
  } catch (erro) {
    if (!(erro instanceof ErroAoSalvar)) throw erro
    mostrarRetorno('Não foi possível salvar, e a mudança não foi feita. Confira o espaço livre e a pasta dos dados.')
    return false
  }
}
