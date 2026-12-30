import dados from '../notas.json'

export interface GrupoDeNotas {
  /** Parte do programa, como "Finanças". Vazia quando o texto não separa por partes. */
  area: string
  itens: string[]
}

export interface Notas {
  versao: string
  /** "AAAA-MM-DD" */
  data: string
  grupos: GrupoDeNotas[]
}

/** Da mais nova à mais antiga. A primeira é a versão em uso; um teste em desktop/testes garante. */
export const NOTAS: Notas[] = dados
export const VERSAO = NOTAS[0]!.versao

export function maisNova(a: string, b: string): boolean {
  const [x, y] = [a, b].map((versao) => versao.split('.').map(Number)) as [number[], number[]]
  const diferente = x.findIndex((numero, i) => numero !== y[i])
  return diferente >= 0 && x[diferente]! > (y[diferente] ?? 0)
}

/**
 * O que mudou desde a última versão vista. Quem atualiza de uma versão sem esta janela vê só a atual,
 * e quem está abrindo o programa pela primeira vez não vê nada.
 */
export function novidadesDesde(vista: string | null, temDados: boolean, notas = NOTAS): Notas[] {
  if (vista === null) return temDados ? notas.slice(0, 1) : []
  return notas.filter(({ versao }) => maisNova(versao, vista))
}

/** Tira a marcação que não faria sentido em texto puro. */
const semMarcacao = (texto: string) =>
  texto
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`/g, '')
    .trim()

/** Lê a descrição de uma Release: títulos separam as partes, e cada linha é um item. */
export function lerNotas(texto: string): GrupoDeNotas[] {
  const grupos: GrupoDeNotas[] = []
  for (const original of texto.split(/\r?\n/)) {
    const linha = original.trim()
    const titulo = /^#{1,6}\s+(.+)$/.exec(linha)
    if (titulo) {
      grupos.push({ area: semMarcacao(titulo[1]!), itens: [] })
      continue
    }
    const item = semMarcacao(linha.replace(/^[-*+]\s+/, ''))
    if (!item) continue
    if (!grupos.length) grupos.push({ area: '', itens: [] })
    grupos.at(-1)!.itens.push(item)
  }
  return grupos.filter(({ itens }) => itens.length > 0)
}
