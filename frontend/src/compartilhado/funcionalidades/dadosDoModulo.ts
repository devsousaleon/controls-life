/** O que um módulo oferece ao backup, sem expor o formato dos seus dados. */
export interface DadosDoModulo {
  obter(): object
  /** Confere dados vindos de fora. Devolve a função que os aplica, ou null se forem inválidos. */
  preparar(valor: unknown): (() => void) | null
  /** Descreve a quantidade de registros, ex.: "12 lançamentos". */
  descrever(valor: unknown): string
}

interface Opcoes<T extends object> {
  obter: () => T
  substituir: (dados: T) => void
  validar: (valor: unknown) => T | null
  contar: (dados: T) => number
  /** Singular e plural do que é contado. */
  unidade: readonly [string, string]
}

export function criarDadosDoModulo<T extends object>(opcoes: Opcoes<T>): DadosDoModulo {
  const { obter, substituir, validar, contar, unidade } = opcoes
  return {
    obter,
    preparar(valor) {
      const dados = validar(valor)
      return dados && (() => substituir(dados))
    },
    descrever(valor) {
      const dados = validar(valor)
      const total = dados ? contar(dados) : 0
      return `${total} ${total === 1 ? unidade[0] : unidade[1]}`
    },
  }
}
