import { lerData, lerNumero } from './numeros'
import { normalizar, type Leitura, type Movimento } from './tipos'

/** Separa as linhas e colunas de um CSV, respeitando aspas. Descobre se o separador é "," ou ";". */
export function separarCsv(texto: string): string[][] {
  const semBom = texto.replace(/^\ufeff/, '')
  const primeira = semBom.split(/\r?\n/, 1)[0] ?? ''
  const separador = (primeira.match(/;/g)?.length ?? 0) > (primeira.match(/,/g)?.length ?? 0) ? ';' : ','

  const linhas: string[][] = []
  let linha: string[] = []
  let celula = ''
  let aspas = false
  for (let i = 0; i < semBom.length; i++) {
    const c = semBom[i]!
    if (aspas) {
      if (c === '"' && semBom[i + 1] === '"') {
        celula += '"'
        i++
      } else if (c === '"') aspas = false
      else celula += c
    } else if (c === '"') aspas = true
    else if (c === separador) {
      linha.push(celula)
      celula = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && semBom[i + 1] === '\n') i++
      linha.push(celula)
      linhas.push(linha)
      linha = []
      celula = ''
    } else celula += c
  }
  if (celula || linha.length) linhas.push([...linha, celula])
  return linhas.filter((l) => l.some((c) => c.trim()))
}

const achar = (cabecalho: string[], nomes: RegExp) => cabecalho.findIndex((c) => nomes.test(c))

/**
 * Lê o CSV da conta do Nubank (Data, Valor, Identificador, Descrição), o da fatura
 * (date, title, amount) e, de forma genérica, CSVs de outros bancos com data, valor e descrição.
 */
export function lerCsv(texto: string): Leitura | null {
  const [cabecalhoOriginal, ...linhas] = separarCsv(texto)
  if (!cabecalhoOriginal) return null
  const cabecalho = cabecalhoOriginal.map(normalizar)

  const colData = achar(cabecalho, /^(data|date|data da transacao|data lancamento|dt)$/)
  const colValor = achar(cabecalho, /^(valor|amount|value|quantia|valor \(r\$\))$/)
  const colDescricao = achar(cabecalho, /^(descricao|title|description|historico|lancamento|estabelecimento)$/)
  const colId = achar(cabecalho, /^(identificador|id)$/)
  if (colData < 0 || colValor < 0 || colDescricao < 0) return null

  // A fatura do Nubank usa colunas em inglês e mostra compras como valores positivos.
  const origem = cabecalho.includes('title') && cabecalho.includes('amount') ? 'cartao' : 'conta'

  const movimentos: Movimento[] = []
  for (const linha of linhas) {
    const data = lerData(linha[colData] ?? '')
    const valor = lerNumero(linha[colValor] ?? '')
    const descricao = (linha[colDescricao] ?? '').trim()
    if (!data || valor === null || valor === 0 || !descricao) continue
    const idExterno = colId >= 0 ? linha[colId]?.trim() || undefined : undefined
    movimentos.push({
      data,
      descricao,
      valor: origem === 'cartao' ? -valor : valor,
      origem,
      ...(idExterno && { idExterno }),
    })
  }
  return { origem, movimentos }
}
