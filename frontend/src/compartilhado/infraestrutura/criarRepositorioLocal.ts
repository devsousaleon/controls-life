import type { Repositorio } from '../funcionalidades/criarStore'

/** Guarda os dados no próprio navegador. `validar` devolve null se estiverem corrompidos. */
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
      const texto = localStorage.getItem(chave)
      if (texto === null) return iniciais
      const dados = ler(texto)
      if (dados) return dados
      // Conserva uma cópia do que não deu para ler, em vez de perder os registros.
      localStorage.setItem(`${chave}:corrompido`, texto)
      return iniciais
    },
    salvar(dados) {
      localStorage.setItem(chave, JSON.stringify(dados))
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
