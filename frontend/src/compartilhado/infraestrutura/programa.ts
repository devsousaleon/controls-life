import type { Armazenamento } from './armazenamento'

export interface OpcoesSegundoPlano {
  /** Fechar a janela deixa o programa ao lado do relógio. */
  bandeja: boolean
  /** Abrir junto com o Windows. Null quando não está disponível, como em desenvolvimento. */
  iniciar: boolean | null
}

/** O que o programa desktop oferece à interface (desktop/preload.cjs). No navegador não existe. */
export interface Programa {
  armazenamento: Armazenamento
  local: {
    /** `escolhida` é vazia quando os dados estão na pasta padrão. */
    obter(): Promise<{ pasta: string; escolhida: string; padrao: string }>
    /** Resultado da última mudança de local, entregue uma vez só. */
    aviso(): Promise<{ tipo: 'sucesso' | 'erro'; texto: string } | null>
    escolher(): Promise<string | null>
    /** Se mudar, o programa reinicia. */
    mudar(pasta: string): Promise<{ mudou: boolean; pasta: string }>
    abrirPasta(): Promise<void>
  }
  segundoPlano: {
    obter(): Promise<OpcoesSegundoPlano>
    /** Devolve como as opções ficaram. */
    mudar(mudanca: Partial<OpcoesSegundoPlano>): Promise<OpcoesSegundoPlano>
  }
  focar(): void
}

declare global {
  var controlsLife: Programa | undefined
}

export const programa = (): Programa | undefined => globalThis.controlsLife
