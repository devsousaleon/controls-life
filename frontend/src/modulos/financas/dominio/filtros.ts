import { normalizar } from '../../../compartilhado/funcionalidades/normalizar'
import { lerDinheiro } from './dinheiro'
import { efeitoNoCaixa } from './resumo'
import type { Lancamento, TipoLancamento } from './tipos'

export type Ordem = 'recentes' | 'antigos' | 'maior' | 'menor'

export interface Filtros {
  busca: string
  tipo: TipoLancamento | 'todos'
  /** Vazio: todas. */
  categorias: string[]
  /** Como foi digitado. Um texto que não é valor não filtra. */
  minimo: string
  maximo: string
  soFixos: boolean
  todoHistorico: boolean
  ordem: Ordem
}

export const FILTROS_INICIAIS: Filtros = {
  busca: '',
  tipo: 'todos',
  categorias: [],
  minimo: '',
  maximo: '',
  soFixos: false,
  todoHistorico: false,
  ordem: 'recentes',
}

/** Quantos filtros estão escondendo lançamentos. A ordem e o alcance da busca não contam. */
export const filtrosAtivos = (f: Filtros): number =>
  [
    f.busca.trim() !== '',
    f.tipo !== 'todos',
    f.categorias.length > 0,
    lerDinheiro(f.minimo) !== null || lerDinheiro(f.maximo) !== null,
    f.soFixos,
  ].filter(Boolean).length

const COMPARAR: Record<Ordem, (a: Lancamento, b: Lancamento) => number> = {
  recentes: (a, b) => b.data.localeCompare(a.data),
  antigos: (a, b) => a.data.localeCompare(b.data),
  maior: (a, b) => b.valor - a.valor || b.data.localeCompare(a.data),
  menor: (a, b) => a.valor - b.valor || b.data.localeCompare(a.data),
}

export function filtrar(lancamentos: Lancamento[], filtros: Filtros): Lancamento[] {
  const { tipo, categorias, soFixos, ordem } = filtros
  const procurado = normalizar(filtros.busca)
  const minimo = lerDinheiro(filtros.minimo) ?? 0
  const maximo = lerDinheiro(filtros.maximo) ?? Infinity
  return lancamentos
    .filter(
      (l) =>
        (tipo === 'todos' || l.tipo === tipo) &&
        (categorias.length === 0 || categorias.includes(l.categoria)) &&
        l.valor >= minimo &&
        l.valor <= maximo &&
        (!soFixos || l.fixoId !== null) &&
        normalizar(`${l.nome} ${l.categoria} ${l.observacao}`).includes(procurado),
    )
    .sort(COMPARAR[ordem])
}

export interface GrupoDoDia {
  data: string
  /** Quanto o caixa mudou com os lançamentos do grupo. */
  total: number
  itens: Lancamento[]
}

/** Junta lançamentos seguidos do mesmo dia, mantendo a ordem recebida. */
export function agruparPorDia(lancamentos: Lancamento[]): GrupoDoDia[] {
  const grupos: GrupoDoDia[] = []
  for (const l of lancamentos) {
    let grupo = grupos.at(-1)
    if (grupo?.data !== l.data) {
      grupo = { data: l.data, total: 0, itens: [] }
      grupos.push(grupo)
    }
    grupo!.itens.push(l)
    grupo!.total += efeitoNoCaixa(l)
  }
  return grupos
}
