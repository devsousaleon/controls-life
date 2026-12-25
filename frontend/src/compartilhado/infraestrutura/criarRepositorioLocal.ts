import { ErroAoSalvar, type Repositorio } from '../funcionalidades/criarStore'
import { armazenamento } from './armazenamento'
import { moverParaCopia } from './copiasCorrompidas'

/** Guarda os dados neste computador, em um save por módulo. `validar` devolve null se estiverem corrompidos. */
export function criarRepositorioLocal<T>(
  chave: string,
  iniciais: T,
  validar: (valor: unknown) => T | null,
): Repositorio<T> {
  function ler(texto: string): T | null {
    try {
      return validar(JSON.parse(texto))
    } catch {
      return null
    }
  }

  return {
    carregar() {
      const texto = armazenamento.ler(chave)
      if (texto === null) return iniciais
      const dados = ler(texto)
      if (dados) return dados
      // Conserva uma cópia do que não deu para ler, em vez de perder os registros.
      moverParaCopia(chave, texto)
      return iniciais
    },
    salvar(dados) {
      try {
        armazenamento.gravar(chave, JSON.stringify(dados, null, 2))
      } catch (erro) {
        throw new ErroAoSalvar(erro)
      }
    },
    observar(aoMudar) {
      const ouvir = (evento: StorageEvent) => {
        if (evento.key === chave || evento.key === null) aoMudar()
      }
      window.addEventListener('storage', ouvir)
      return () => window.removeEventListener('storage', ouvir)
    },
  }
}
