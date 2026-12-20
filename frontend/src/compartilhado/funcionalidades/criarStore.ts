/** Contrato de armazenamento. Hoje é um arquivo na pasta escolhida; amanhã pode ser uma API. */
export interface Repositorio<T> {
  carregar(): T
  salvar(dados: T): void
  /** Avisa quando os dados mudam por fora (outra aba, outro programa ou troca de pasta). Devolve a função que cancela. */
  observar(aoMudar: () => void): () => void
}

/** Estado em memória, sempre sincronizado com o repositório. */
export function criarStore<T extends object>(repositorio: Repositorio<T>) {
  let dados = repositorio.carregar()
  const ouvintes = new Set<() => void>()
  const emitir = () => ouvintes.forEach((ouvinte) => ouvinte())

  repositorio.observar(() => {
    dados = repositorio.carregar()
    emitir()
  })

  return {
    obter: () => dados,
    assinar(ouvinte: () => void) {
      ouvintes.add(ouvinte)
      return () => {
        ouvintes.delete(ouvinte)
      }
    },
    atualizar(mudanca: Partial<T>) {
      const novos = { ...dados, ...mudanca }
      repositorio.salvar(novos)
      dados = novos
      emitir()
    },
  }
}
