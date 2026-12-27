import type { Armazenamento } from './armazenamento'

/** Saves em arquivo (mobile/android, ArquivosPlugin.java). Cada método devolve um JSON { valor } ou { erro }. */
interface SavesAndroid {
  chaves(): string
  ler(chave: string): string
  gravar(chave: string, texto: string): string
  remover(chave: string): string
}

export interface PluginsAndroid {
  Arquivos: {
    salvar(arquivo: { nome: string; conteudo: string; tipo: string }): Promise<{ salvo: boolean }>
  }
  App: {
    addListener(
      evento: 'backButton',
      ouvinte: (dados: { canGoBack: boolean }) => void,
    ): { remove(): unknown } | Promise<{ remove(): unknown }>
    minimizeApp(): Promise<void>
    getInfo(): Promise<{ version: string }>
  }
  /** AtualizacaoPlugin.java */
  Atualizacao: {
    /** Baixa e confere. Se o mesmo arquivo já estiver no aparelho, não baixa de novo. */
    baixar(apk: { url: string; tamanho: number; sha256: string }): Promise<void>
    cancelar(): Promise<void>
    /** Abre a tela de instalação do Android. Falso se a pessoa não permitir. */
    instalar(): Promise<{ aberto: boolean }>
    limpar(): Promise<void>
    addListener(evento: 'progresso', ouvinte: (dados: { baixado: number }) => void): unknown
  }
}

declare global {
  // Colocados pelo app Android antes de a página abrir. No Windows e no navegador não existem.
  var controlsLifeSaves: SavesAndroid | undefined
  var Capacitor: { Plugins: PluginsAndroid } | undefined
}

export const ehAndroid = () => globalThis.controlsLifeSaves !== undefined

export const pluginsAndroid = (): PluginsAndroid | undefined => (ehAndroid() ? globalThis.Capacitor?.Plugins : undefined)

function abrir<T>(resposta: string): T {
  const { erro, valor } = JSON.parse(resposta) as { erro?: string; valor: T }
  if (erro !== undefined) throw new Error(erro)
  return valor
}

export const savesAndroid = (): Armazenamento | undefined => {
  const saves = globalThis.controlsLifeSaves
  return (
    saves && {
      chaves: () => abrir<string[]>(saves.chaves()),
      ler: (chave) => abrir<string | null>(saves.ler(chave)),
      gravar: (chave, texto) => void abrir(saves.gravar(chave, texto)),
      remover: (chave) => void abrir(saves.remover(chave)),
    }
  )
}

/**
 * Valor do `accept` de um campo de arquivo. O Android não conhece alguns formatos, como OFX, e
 * deixaria esses arquivos bloqueados; lá aparecem todos, e o conteúdo é conferido depois.
 */
export const formatosDoSeletor = (formatos: string) => (ehAndroid() ? undefined : formatos)
