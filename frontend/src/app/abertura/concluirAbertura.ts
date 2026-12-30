import { ligarAtualizacao } from '../atualizacao/funcionalidades/atualizacao'

/** Tempo para a animação ser vista, contado desde que a página começou a carregar. */
const MINIMO = 2000
/** A internet nunca segura a abertura por mais do que isto; a busca continua em segundo plano. */
const LIMITE_DA_BUSCA = 4000
const SAIDA = 350

const espera = (ms: number) => new Promise<void>((continuar) => setTimeout(continuar, ms))
let conclusao: Promise<void> | undefined

/**
 * A tela de abertura está no index.html, para aparecer antes de a interface carregar. Quando esta função
 * roda, os dados dos módulos já foram lidos: falta procurar atualizações e tirar a tela.
 * Pode ser chamada mais de uma vez: a promessa é a mesma.
 */
export const concluirAbertura = () => (conclusao ??= concluir())

async function concluir() {
  const busca = ligarAtualizacao()
  const tela = document.getElementById('abertura')
  if (!tela) return
  const texto = tela.querySelector('.abertura__texto')
  if (busca && texto) texto.textContent = 'Procurando atualizações…'
  await Promise.all([
    Promise.race([busca, espera(LIMITE_DA_BUSCA)]),
    espera(MINIMO - performance.now()),
  ])
  document.getElementById('root')?.removeAttribute('inert')
  tela.classList.add('abertura--saindo')
  await espera(SAIDA)
  tela.remove()
}
