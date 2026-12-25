import { programa } from './programa'

export type PermissaoNotificacao = NotificationPermission | 'indisponivel'

export function permissaoNotificacao(): PermissaoNotificacao {
  return 'Notification' in window ? Notification.permission : 'indisponivel'
}

export async function pedirPermissao(): Promise<PermissaoNotificacao> {
  return 'Notification' in window ? Notification.requestPermission() : 'indisponivel'
}

interface Conteudo {
  titulo: string
  texto: string
  /** Avisos com o mesmo id se substituem, em vez de acumular. */
  id: string
  /** Endereço interno aberto ao clicar, ex.: "#/ponto". */
  destino: string
}

export function notificar({ titulo, texto, id, destino }: Conteudo) {
  if (permissaoNotificacao() !== 'granted') return
  try {
    const aviso = new Notification(titulo, { body: texto, tag: id, icon: '/favicon.svg' })
    aviso.onclick = () => {
      window.focus()
      programa()?.focar()
      window.location.hash = destino
      aviso.close()
    }
  } catch {
    // Navegadores de celular não aceitam este formato. O aviso dentro do app continua valendo.
  }
}
