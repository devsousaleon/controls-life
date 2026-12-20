import { chaveDoEstabelecimento } from '../../../dominio/analise'
import type { Lancamento, TipoLancamento } from '../../../dominio/tipos'

/** Filtro que um cartão da tela mensal aplica na lista de lançamentos. */
export interface FiltroLista {
  /** Identifica quem criou o filtro, para destacar o item clicado. */
  origem: 'resumo' | 'categoria' | 'lugar'
  /** O nome do item clicado no cartão. */
  nome: string
  /** O que aparece no aviso acima da lista. */
  rotulo: string
  aceita: (lancamento: Lancamento) => boolean
}

const TIPOS_DO_RESUMO: Record<string, { tipos: TipoLancamento[]; rotulo: string }> = {
  Ganhos: { tipos: ['ganho'], rotulo: 'Ganhos' },
  Gastos: { tipos: ['gasto'], rotulo: 'Gastos' },
  Investido: { tipos: ['investimento', 'resgate'], rotulo: 'Investimentos e resgates' },
}

export function filtroDoResumo(nome: string): FiltroLista {
  const { tipos, rotulo } = TIPOS_DO_RESUMO[nome] ?? { tipos: [], rotulo: nome }
  return { origem: 'resumo', nome, rotulo, aceita: (l) => tipos.includes(l.tipo) }
}

export const filtroDaCategoria = (categoria: string): FiltroLista => ({
  origem: 'categoria',
  nome: categoria,
  rotulo: `Gastos com ${categoria}`,
  aceita: (l) => l.tipo === 'gasto' && l.categoria === categoria,
})

export const filtroDoLugar = (chave: string, nome: string): FiltroLista => ({
  origem: 'lugar',
  nome: chave,
  rotulo: `Gastos em ${nome}`,
  aceita: (l) => l.tipo === 'gasto' && chaveDoEstabelecimento(l.nome) === chave,
})

/** Nome do item escolhido num cartão, ou null se o filtro veio de outro cartão. */
export const escolhidoEm = (filtro: FiltroLista | null, origem: FiltroLista['origem']) =>
  filtro?.origem === origem ? filtro.nome : null
