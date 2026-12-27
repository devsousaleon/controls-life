import { mostrarRetorno } from '../funcionalidades/retorno'
import { pluginsAndroid } from './android'

/**
 * Entrega um arquivo à pessoa: vai para os downloads ou, no Android, para onde ela escolher.
 * Devolve false se ela desistir ou se não der para gravar.
 */
export async function baixarArquivo(nome: string, conteudo: string, tipo: string): Promise<boolean> {
  const android = pluginsAndroid()
  if (android) {
    try {
      // O seletor do Android espera o tipo sem parâmetros, como charset.
      return (await android.Arquivos.salvar({ nome, conteudo, tipo: tipo.split(';')[0]! })).salvo
    } catch {
      mostrarRetorno('Não foi possível salvar o arquivo.')
      return false
    }
  }

  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
