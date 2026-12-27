import { pluginsAndroid } from '../../compartilhado/infraestrutura/android'

/** Janela, menu ou submenu aberto por último. */
const janelaAberta = () =>
  [...document.querySelectorAll('.MuiModal-root:not(.MuiModal-hidden)')].at(-1)

/**
 * Botão voltar do Android: fecha o que estiver aberto, depois volta ao módulo anterior e, sem ter
 * para onde voltar, deixa o app em segundo plano. Devolve a função que desliga.
 */
export function ligarBotaoVoltar(): () => void {
  const app = pluginsAndroid()?.App
  if (!app) return () => {}

  const ouvinte = app.addListener('backButton', ({ canGoBack }) => {
    const janela = janelaAberta()
    // As janelas já sabem fechar com Esc, inclusive as que não podem ser fechadas agora.
    if (janela) janela.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    else if (canGoBack) window.history.back()
    else void app.minimizeApp()
  })
  return () => void Promise.resolve(ouvinte).then((o) => o.remove())
}
