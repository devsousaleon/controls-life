import { diaValido } from '../../../../compartilhado/funcionalidades/tempo'
import { lerNumero } from './numeros'
import { MESES, normalizar, type Leitura, type Movimento, type SaldoDoBanco } from './tipos'

const MES = `(${MESES.join('|')})`
/** Valor no fim da linha, com sinal e "R$" opcionais. */
const VALOR_FIM = /\s*([-−–+]\s?)?(R\$\s?)?(\d{1,3}(?:\.\d{3})*,\d{2})$/i

const numeroDoMes = (nome: string) => MESES.indexOf(nome.toLowerCase().slice(0, 3)) + 1
const doisDigitos = (n: number | string) => String(n).padStart(2, '0')

/** Separa "Uber *Trip R$ 23,45" em texto e valor (centavos com sinal). */
function separarValor(linha: string): { texto: string; valor: number } | null {
  const achado = VALOR_FIM.exec(linha)
  if (!achado) return null
  const valor = lerNumero(achado[3]!)
  if (valor === null) return null
  // "+" e ausência de sinal são positivos; só o menos inverte.
  const sinal = achado[1] && !achado[1].startsWith('+') ? -1 : 1
  return { texto: linha.slice(0, achado.index).trim(), valor: sinal * valor }
}

// ---------------------------------------------------------------- Fatura do cartão

/** Ano e mês do vencimento, usados para dar ano às datas "06 NOV" da fatura. */
function vencimento(texto: string, hoje: string): { ano: number; mes: number } {
  const padroes = [
    new RegExp(`vencimento[^\\d]{0,30}(\\d{1,2})\\s${MES}\\.?\\s(\\d{4})`, 'i'),
    new RegExp(`fatura[^\\d]{0,20}(\\d{1,2})\\s${MES}\\.?\\s(\\d{4})`, 'i'),
    new RegExp(`(\\d{1,2})\\s${MES}\\.?\\s(\\d{4})`, 'i'),
  ]
  for (const padrao of padroes) {
    const achado = padrao.exec(texto)
    if (achado) return { ano: Number(achado[3]), mes: numeroDoMes(achado[2]!) }
  }
  return { ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) }
}

export function lerFatura(linhas: string[], hoje: string): Movimento[] {
  const texto = linhas.join('\n')
  const venc = vencimento(texto, hoje)
  const dataCurta = (dia: string, mes: string): string | null => {
    const m = numeroDoMes(mes)
    // Compras de meses depois do vencimento são do ano anterior (fatura de janeiro com compras de dezembro).
    const ano = m > venc.mes ? venc.ano - 1 : venc.ano
    // Parcela de uma compra em 29 de fevereiro: vale o último ano em que esse dia existiu.
    for (let recuo = 0; recuo < 4; recuo++) {
      const data = `${ano - recuo}-${doisDigitos(m)}-${doisDigitos(dia)}`
      if (diaValido(data)) return data
    }
    return null
  }

  // Parcelas antigas aparecem com a data da compra; ficam no início do período da fatura.
  const periodo = new RegExp(`transa[cç][oõ]es\\s+de\\s+(\\d{1,2})\\s${MES}`, 'i').exec(texto)
  const inicio = periodo ? dataCurta(periodo[1]!, periodo[2]!) : null

  const linhaDeCompra = new RegExp(`^(\\d{1,2})\\s${MES}\\.?\\s+(.+)$`, 'i')
  const movimentos: Movimento[] = []
  for (const linha of linhas) {
    const achado = linhaDeCompra.exec(linha)
    if (!achado) continue
    const separado = separarValor(achado[3]!)
    if (!separado) continue
    const descricao = separado.texto
      .replace(/^[•·*.]{2,}\s?\d{4}\s*/, '') // final do cartão: "•••• 1234"
      .trim()
    if (!descricao || /^(total|saldo|fatura anterior)/i.test(descricao)) continue

    let data = dataCurta(achado[1]!, achado[2]!)
    if (!data) continue
    if (inicio && data < inicio) data = inicio
    // Na fatura, compra é positiva; crédito e pagamento vêm com menos.
    movimentos.push({ data, descricao, valor: -separado.valor, origem: 'cartao' })
  }
  return movimentos
}

// ---------------------------------------------------------------- Extrato da conta

/** Começo das descrições do extrato; uma linha assim inicia uma nova transação. */
const INICIO_TRANSACAO =
  /^(transfer[eê]ncia|pix\b|compra|pagamento|aplica[cç][aã]o|resgate|dinheiro|dep[oó]sito|estorno|reembolso|tarifa|saque|recarga|boleto|cr[eé]dito|d[eé]bito|iof|juros|rendimento|valor adicionado|portabilidade|ted\b|doc\b|cashback|antecipa[cç][aã]o|empr[eé]stimo|encerramento|guardado|resgatado)/i
/** Cabeçalho e rodapé de página: encerram a transação em andamento e são descartados. */
const RODAPE = new RegExp(
  [
    'ouvidoria', 'tem alguma d[uú]vida', 'extrato gerado', '^\\d+\\s+de\\s+\\d+$', '0800 \\d', '4020[ -]\\d',
    'capitais e regi[oõ]es', 'demais localidades', 'asseguramos', 'valores em r\\$',
    'o saldo l[ií]quido corresponde', 'n[aã]o nos responsabilizamos', 'nu financeira', '^cnpj', '^investimento pagamento$',
    '^cpf\\b', '^\\d{1,2} de [a-zç]+ de \\d{4} a ',
  ].join('|'),
  'i',
)
const IGNORAR = /^(saldo|rendimento l[ií]quido|movimenta[cç][oõ]es|total de entradas|total de sa[ií]das)/i

export function lerExtrato(linhas: string[]): Movimento[] {
  const cabecalhoDoDia = new RegExp(`^(\\d{1,2})\\s${MES}\\.?\\s(\\d{4})\\b\\s*(.*)$`, 'i')
  const movimentos: Movimento[] = []
  let dia: string | null = null
  let sentido: 1 | -1 | null = null
  let atual: { partes: string[]; valor: number | null } | null = null

  // O nome do titular vem na linha antes do CPF, no cabeçalho de cada página.
  const linhaDoCpf = linhas.findIndex((l) => /^cpf\b/i.test(l.trim()))
  const titular = linhaDoCpf > 0 ? normalizar(linhas[linhaDoCpf - 1]!) : ''

  const fechar = () => {
    if (atual?.valor && dia && sentido) {
      const descricao = atual.partes.join(' - ').replace(/\s+/g, ' ').trim()
      if (descricao) {
        const entreContas = titular.length > 5 && normalizar(descricao).includes(titular)
        movimentos.push({
          data: dia,
          descricao,
          valor: sentido * Math.abs(atual.valor),
          origem: 'conta',
          ...(entreContas && { entreContas }),
        })
      }
    }
    atual = null
  }

  const mudarSentido = (texto: string) => {
    if (/total de entradas/i.test(texto)) sentido = 1
    else if (/total de sa[ií]das/i.test(texto)) sentido = -1
  }

  for (const original of linhas) {
    let linha = original.trim()
    if (!linha) continue
    if (RODAPE.test(linha)) {
      fechar()
      continue
    }

    const cabecalho = cabecalhoDoDia.exec(linha)
    if (cabecalho) {
      fechar()
      const data = `${cabecalho[3]}-${doisDigitos(numeroDoMes(cabecalho[2]!))}-${doisDigitos(cabecalho[1]!)}`
      dia = diaValido(data) ? data : null
      sentido = null
      linha = cabecalho[4]!.trim()
      if (!linha) continue
    }
    if (IGNORAR.test(linha)) {
      fechar()
      mudarSentido(linha)
      continue
    }

    const separado = separarValor(linha)
    const texto = separado ? separado.texto : linha
    const valor = separado ? separado.valor : null

    if (!texto) {
      // Valor sozinho na linha: pertence à transação em andamento.
      if (atual && atual.valor === null) atual.valor = valor
      continue
    }
    const comeca = INICIO_TRANSACAO.test(texto)
    // Texto solto sem valor fora de uma transação (nome do titular, número da conta) é ignorado.
    if (!atual && !comeca && valor === null) continue
    const novaTransacao = comeca || (valor !== null && atual?.valor != null)
    if (novaTransacao || !atual) {
      fechar()
      atual = { partes: [texto], valor }
    } else {
      atual.partes.push(texto)
      if (atual.valor === null) atual.valor = valor
    }
  }
  fechar()
  return movimentos
}

/** "Saldo final do período", com a data do fim do período no cabeçalho. Sem os dois, não há o que conferir. */
function lerSaldoFinal(linhas: string[]): SaldoDoBanco | null {
  const periodo = linhas
    .map((l) => /\ba (\d{1,2}) de ([a-zç]+) de (\d{4})\b/i.exec(l))
    .find((achado) => achado !== null)
  const linha = linhas.find((l) => /^saldo final\b/i.test(l))
  const separado = linha ? separarValor(linha) : null
  if (!periodo || !separado) return null
  const data = `${periodo[3]}-${doisDigitos(numeroDoMes(periodo[2]!))}-${doisDigitos(periodo[1]!)}`
  return diaValido(data) ? { valor: separado.valor, data } : null
}

function leituraDoExtrato(linhas: string[], movimentos: Movimento[]): Leitura {
  const saldo = lerSaldoFinal(linhas)
  return { origem: 'conta', movimentos, ...(saldo && { saldo }) }
}

// ---------------------------------------------------------------- Escolha do tipo de PDF

/** Lê o texto de um PDF do Nubank, já separado em linhas, e descobre se é fatura ou extrato. */
export function lerPdfNubank(linhas: string[], hoje: string): Leitura | null {
  const limpas = linhas.map((l) => l.replace(/[\s\u00a0]+/g, ' ').trim()).filter(Boolean)
  const texto = limpas.join('\n')
  const pareceExtrato = /total de (entradas|sa[ií]das)|saldo (do dia|final|inicial)/i.test(texto)
  const pareceFatura = /fatura/i.test(texto) && /vencimento|transa[cç][oõ]es de/i.test(texto)

  if (pareceExtrato && !pareceFatura) return leituraDoExtrato(limpas, lerExtrato(limpas))
  if (pareceFatura && !pareceExtrato) return { origem: 'cartao', movimentos: lerFatura(limpas, hoje) }

  const conta = lerExtrato(limpas)
  const cartao = lerFatura(limpas, hoje)
  if (!conta.length && !cartao.length) return null
  return conta.length >= cartao.length
    ? leituraDoExtrato(limpas, conta)
    : { origem: 'cartao', movimentos: cartao }
}
