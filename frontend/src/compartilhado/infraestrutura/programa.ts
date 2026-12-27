import type { Armazenamento } from './armazenamento'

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
  focar(): void
  segundoPlano: {
    obter(): Promise<OpcoesSegundoPlano>
    mudar(mudanca: Partial<Pick<OpcoesSegundoPlano, 'bandeja' | 'atalho'>>): Promise<OpcoesSegundoPlano>
  }
  ponto: {
    /** Atualiza o menu da bandeja. Sem `acao`, não há o que bater. */
    mostrar(ponto: { resumo: string; acao: string | null }): void
    /** Avisa quando a pessoa bate o ponto pela bandeja ou pelo atalho. Devolve a função que cancela. */
    aoBater(ouvinte: () => void): () => void
  }
}

export interface OpcoesSegundoPlano {
  /** Fechar a janela deixa o programa na bandeja, com os avisos ativos. */
  bandeja: boolean
  /** Atalho global para bater o ponto. */
  atalho: boolean
  /** O atalho está ligado, mas outro programa já usa a combinação. */
  atalhoOcupado: boolean
}

declare global {
  var controlsLife: Programa | undefined
}

export const programa = (): Programa | undefined => globalThis.controlsLife
