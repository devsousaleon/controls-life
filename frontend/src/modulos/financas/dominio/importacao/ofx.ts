import { lerData, lerNumero } from './numeros'
import type { Leitura, Movimento } from './tipos'

/** Valor de uma tag OFX; funciona com e sem a tag de fechamento (formato SGML antigo). */
function campo(bloco: string, tag: string): string {
  const achado = new RegExp(`<${tag}>([^<\\r\\n]*)`, 'i').exec(bloco)
  return (achado?.[1] ?? '').trim()
}

const decodificar = (texto: string) =>
  texto
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')

/** Lê arquivos OFX de conta e de cartão. Os valores já vêm com sinal: negativo é saída. */
export function lerOfx(texto: string): Leitura | null {
  if (!/<OFX>/i.test(texto)) return null
  const origem = /<CCSTMTRS>|<CREDITCARDMSGSRSV1>/i.test(texto) ? 'cartao' : 'conta'

  const movimentos: Movimento[] = []
  for (const bloco of texto.split(/<STMTTRN>/i).slice(1)) {
    const data = lerData(campo(bloco, 'DTPOSTED'))
    const valor = lerNumero(campo(bloco, 'TRNAMT'))
    const descricao = decodificar(campo(bloco, 'MEMO') || campo(bloco, 'NAME'))
    const idExterno = campo(bloco, 'FITID')
    if (!data || valor === null || valor === 0 || !descricao) continue
    movimentos.push({ data, descricao, valor, origem, ...(idExterno && { idExterno }) })
  }
  const [, blocoDoSaldo = ''] = texto.split(/<LEDGERBAL>/i)
  const valor = lerNumero(campo(blocoDoSaldo, 'BALAMT'))
  const data = lerData(campo(blocoDoSaldo, 'DTASOF'))
  const temSaldo = origem === 'conta' && valor !== null && data !== null
  return { origem, movimentos, ...(temSaldo && { saldo: { valor, data } }) }
}
