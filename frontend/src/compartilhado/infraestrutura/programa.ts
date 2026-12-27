import type { Armazenamento } from './armazenamento'

export interface OpcoesSegundoPlano {
  /** Fechar a janela deixa o programa ao lado do relógio. */
  bandeja: boolean
  /** Abrir junto com o Windows. Null quando não está disponível, como em desenvolvimento. */
  iniciar: boolean | null
  /** Atalho global para bater o ponto. */
  atalho: boolean
  /** O atalho está ligado, mas outro programa já usa a combinação. */
  atalhoOcupado: boolean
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
    mudar(mudanca: Partial<Omit<OpcoesSegundoPlano, 'atalhoOcupado'>>): Promise<OpcoesSegundoPlano>
  }
  focar(): void
  ponto: {
    /** Atualiza o menu da bandeja. Sem `acao`, não há o que bater. */
    mostrar(ponto: { resumo: string; acao: string | null }): void
    /** Avisa quando a pessoa bate o ponto pela bandeja ou pelo atalho. Devolve a função que cancela. */
    aoBater(ouvinte: () => void): () => void
  }
}

declare global {
  var controlsLife: Programa | undefined
}

export const programa = (): Programa | undefined => globalThis.controlsLife
