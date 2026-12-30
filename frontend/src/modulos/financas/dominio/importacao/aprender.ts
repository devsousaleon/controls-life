import { CATEGORIA_RESERVA, type Lancamento } from '../tipos'
import { categoriaDoGasto } from './classificar'
import { normalizar } from './tipos'

/** O mesmo lugar em parcelas diferentes é um só: "Loja X - Parcela 2/6" vira "loja x". */
const chaveDe = (texto: string) => normalizar(texto).replace(/\s*-?\s*(parcela\s*)?\d+\s*\/\s*\d+$/, '')

/**
 * Categorias que a pessoa escolheu no lugar da automática, pelo nome do lugar. Sai do próprio
 * histórico: vale a mais recente, e desfazer a troca volta à automática.
 */
export function aprenderCategorias(existentes: Lancamento[]): (...textos: string[]) => string | null {
  const escolhas = new Map<string, { data: string; categoria: string }>()
  for (const { tipo, nome, observacao, categoria, data } of existentes) {
    // "Outros" também é o destino de uma categoria removida, então não indica uma escolha.
    if (tipo !== 'gasto' || categoria === CATEGORIA_RESERVA) continue
    if (categoria === categoriaDoGasto(observacao || nome) || categoria === categoriaDoGasto(nome)) continue
    for (const chave of [chaveDe(nome), chaveDe(observacao)]) {
      const anterior = escolhas.get(chave)
      if (chave && (!anterior || data >= anterior.data)) escolhas.set(chave, { data, categoria })
    }
  }
  return (...textos) => {
    for (const texto of textos) {
      const escolha = escolhas.get(chaveDe(texto))
      if (escolha) return escolha.categoria
    }
    return null
  }
}
