import { useSyncExternalStore } from 'react'
import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { pluginsAndroid } from '../../../compartilhado/infraestrutura/android'
import { criarAtualizacaoAndroid } from '../../../compartilhado/infraestrutura/atualizacaoAndroid'
import { programa, type EstadoAtualizacao, type Programa } from '../../../compartilhado/infraestrutura/programa'

let atual: EstadoAtualizacao | null = null
let conferida: Promise<void> | undefined
let android: Programa['atualizacao'] | undefined
const ouvintes = new Set<() => void>()

function obterApi() {
  const plugins = pluginsAndroid()
  if (plugins) android ??= criarAtualizacaoAndroid(plugins)
  return programa()?.atualizacao ?? android
}

function definir(estado: EstadoAtualizacao) {
  if (estado.fase === 'atualizado' && atual?.fase !== 'atualizado') mostrarRetorno(estado.mensagem)
  atual = estado
  ouvintes.forEach((ouvinte) => ouvinte())
}

/**
 * Começa a acompanhar e avisa que a interface abriu, o que também inicia a primeira busca. A promessa termina
 * com a resposta dessa busca; o download, se houver, continua depois. No navegador não há o que esperar.
 */
export function ligarAtualizacao(): Promise<void> | undefined {
  const atualizacao = obterApi()
  if (!atualizacao) return undefined
  return (conferida ??= (async () => {
    atualizacao.aoMudar(definir)
    try {
      definir(await atualizacao.pronto())
    } catch {
      return
    }
    await new Promise<void>((continuar) => {
      const conferir = () => {
        if (atual?.fase === 'verificando') return
        ouvintes.delete(conferir)
        continuar()
      }
      ouvintes.add(conferir)
      conferir()
    })
  })())
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

/** Null no navegador e até o programa responder. */
export const useAtualizacao = () => useSyncExternalStore(assinar, () => atual)

export async function pedirAtualizacao(acao: (api: Programa['atualizacao']) => Promise<EstadoAtualizacao>) {
  const atualizacao = obterApi()
  if (!atualizacao) return
  try {
    definir(await acao(atualizacao))
  } catch {
    mostrarRetorno('Não foi possível concluir. Tente de novo.')
  }
}
