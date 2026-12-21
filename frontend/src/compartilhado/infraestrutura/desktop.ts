/**
 * Ponte com o aplicativo para Windows (Electron), exposta pelo desktop/preload.cjs.
 * No navegador ela não existe, e o sistema segue com as APIs do navegador.
 */

export interface PastaDesktop {
  nome: string
  caminho: string
}

export interface EstadoAtualizacao {
  revision: number
  phase:
    | 'idle'
    | 'configured'
    | 'connecting'
    | 'checking'
    | 'no-release'
    | 'current'
    | 'available'
    | 'blocked'
    | 'downloading'
    | 'ready'
    | 'installing'
    | 'updated'
    | 'cancelled'
    | 'error'
  message: string
  latestVersion: string | null
  downloaded: number
  total: number
  configured: boolean
  repository: string
  enabled: boolean
  authenticated: boolean
  currentVersion: string
  /** Só o executável portátil consegue instalar a atualização. */
  supported: boolean
  lastCheckedAt: string | null
  issue: string
  busy: boolean
  canUpdate: boolean
  automaticBlocked: boolean
}

export interface ControlsLifeDesktop {
  info(): Promise<{ versao: string; empacotado: boolean }>
  pasta: {
    salva(): Promise<PastaDesktop | null>
    escolher(): Promise<PastaDesktop | null>
    usar(caminho: string): Promise<void>
    ler(caminho: string, arquivo: string): Promise<{ texto: string; versao: number } | null>
    escrever(caminho: string, arquivo: string, texto: string): Promise<number>
    mostrar(caminho: string): Promise<void>
  }
  github: {
    status(): Promise<EstadoAtualizacao>
    connect(valor: { repository: string; token: string; enabled: boolean }): Promise<EstadoAtualizacao>
    enable(valor: boolean): Promise<EstadoAtualizacao>
    disconnect(): Promise<EstadoAtualizacao>
    check(): Promise<EstadoAtualizacao>
    update(): Promise<EstadoAtualizacao>
    cancel(): Promise<EstadoAtualizacao>
    subscribe(aoMudar: (estado: EstadoAtualizacao) => void): () => void
  }
}

declare global {
  interface Window {
    controlsLifeDesktop?: ControlsLifeDesktop
    /** Chamado pelo aplicativo antes de fechar a janela, para esperar as gravações. */
    controlsLifeAntesDeFechar?: () => Promise<void>
  }
}

export const desktop: ControlsLifeDesktop | null =
  typeof window !== 'undefined' ? (window.controlsLifeDesktop ?? null) : null
