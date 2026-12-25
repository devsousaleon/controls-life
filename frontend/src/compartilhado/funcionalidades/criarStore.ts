/** O armazenamento recusou a gravação, em geral por falta de espaço. Nada foi alterado. */
export class ErroAoSalvar extends Error {
  constructor(causa: unknown) {
    super('Não foi possível salvar os dados.', { cause: causa })
    this.name = 'ErroAoSalvar'
  }
}

/** Contrato de armazenamento. Hoje é o navegador; amanhã pode ser uma API. */
export interface Repositorio<T> {
  carregar(): T
  /** Lança `ErroAoSalvar` se não conseguir gravar. */
  salvar(dados: T): void
  /** Avisa quando os dados mudam fora desta aba. Devolve a função que cancela. */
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
