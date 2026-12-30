import { pagamentoValido, type CamposLancamento, type Lancamento, type TipoLancamento } from '../tipos'
import { passaParaCartao } from '../livro'
import { valorComSinal } from '../resumo'
import { aprenderCategorias } from './aprender'
import { normalizar, type ItemImportacao, type Movimento } from './tipos'

const TAMANHO_NOME = 80
const TAMANHO_OBSERVACAO = 200

/** Palavras que indicam a categoria de um gasto. A ordem importa: a primeira que bater vale. */
const CATEGORIAS_DE_GASTO: [string, RegExp][] = [
  ['Assinaturas', /netflix|spotify|youtube|disney|hbo|\bmax\b|prime video|amazon prime|apple\.com|google one|google play|globoplay|deezer|paramount|crunchyroll|icloud|microsoft|adobe|openai|chatgpt|claude\.ai|anthropic/],
  ['Restaurantes', /ifood|ifd\*|restaurante|lanchonete|padaria|pizza|burger|mcdonald|\bbk\b|cafe|cafeteria|\bbar\b|rappi|sushi|churrascaria|food|lanches|acai|sorvete|starbucks|subway|habib/],
  ['Transporte', /uber|\b99\b|99app|99pop|cabify|posto|combustivel|shell|ipiranga|petrobras|br mania|estaciona|metro|bilhete unico|sem parar|veloe|conectcar|pedagio|onibus|passagem|latam|gol linhas|azul linhas/],
  ['Saúde', /farmacia|drogaria|droga|raia|pague menos|panvel|hospital|clinica|laborator|medic|odonto|dentista|unimed|hapvida|amil|academia|smartfit|smart fit|bluefit/],
  ['Educação', /escola|faculdade|curso|udemy|alura|livraria|colegio|universidade|rocketseat|coursera/],
  ['Lazer', /cinema|ingresso|sympla|steam|playstation|xbox|nintendo|teatro|parque|eventim|ticket/],
  ['Moradia', /aluguel|condominio|energia|enel|cemig|light s|copel|celesc|sabesp|copasa|saneamento|\bagua\b|\bgas\b|comgas|internet|vivo|claro|\btim\b|\boi\b/],
  ['Compras', /amazon|mercadolivre|mercado livre|shopee|magalu|magazine|americanas|aliexpress|shein|renner|riachuelo|c&a|zara|centauro|netshoes|kabum|casas bahia|leroy/],
  ['Mercado', /mercado|supermerc|atacad|assai|carrefour|pao de acucar|hortifruti|sacolao|quitanda|acougue|hiper/],
]

export function categoriaDoGasto(descricao: string): string {
  const texto = normalizar(descricao)
  return CATEGORIAS_DE_GASTO.find(([, padrao]) => padrao.test(texto))?.[0] ?? 'Outros'
}

/**
 * Nomes curtos para as descrições longas do extrato. O nome da outra pessoa pode vir na mesma
 * parte do tipo ("Transferência Recebida FULANO - …") ou na seguinte ("… pelo Pix - FULANO - …").
 */
const RESUMOS: [RegExp, string][] = [
  [/^transfer[eê]ncia enviada pelo pix\s*/i, 'Pix enviado'],
  [/^transfer[eê]ncia recebida pelo pix\s*/i, 'Pix recebido'],
  [/^transfer[eê]ncia enviada\s*/i, 'Transferência enviada'],
  [/^transfer[eê]ncia recebida\s*/i, 'Transferência recebida'],
  [/^compra no d[eé]bito\s*/i, 'Débito'],
  [/^pagamento de boleto( efetuado)?\s*/i, 'Boleto'],
  [/^reembolso recebido pelo pix\s*/i, 'Reembolso Pix'],
]

function nomeCurto(descricao: string): string {
  const partes = descricao.split(/\s+-\s+/).map((p) => p.trim()).filter(Boolean)
  const primeira = partes[0] ?? ''
  const achado = RESUMOS.find(([padrao]) => padrao.test(primeira))
  const contraparte = achado ? primeira.replace(achado[0], '').trim() || partes[1] : undefined
  const nome = achado && contraparte ? `${achado[1]}: ${contraparte}` : descricao
  return nome.length > TAMANHO_NOME ? `${nome.slice(0, TAMANHO_NOME - 1)}…` : nome
}

interface Sugestao {
  tipo: TipoLancamento
  categoria: string
  incluir: boolean
  aviso: string | null
}

const sugerir = (tipo: TipoLancamento, categoria: string, aviso: string | null = null): Sugestao => ({
  tipo,
  categoria,
  incluir: aviso === null,
  aviso,
})

/** Escolhe tipo e categoria a partir da descrição e do sinal do valor. */
export function classificar({ descricao, valor, origem }: Movimento): Sugestao {
  const texto = normalizar(descricao)

  if (origem === 'cartao') {
    if (/^pagamento|pagamento (em|recebido|da fatura)/.test(texto)) {
      return sugerir('fatura', 'Outros', 'Pagamento da fatura: entra pelo extrato da conta. Marque só se não for importá-lo.')
    }
    return valor > 0 ? sugerir('ganho', 'Outros') : sugerir('gasto', categoriaDoGasto(descricao))
  }

  if (/pagamento de fatura|pagamento da fatura/.test(texto)) {
    return sugerir('fatura', 'Outros')
  }
  const caixinha = /caixinha|\brdb\b|guardado|aplicacao|resgate|resgatado|cdb|tesouro|investimento/.test(texto)
  if (caixinha) return sugerir(valor < 0 ? 'investimento' : 'resgate', 'Caixinha')
  if (valor > 0) {
    if (/salario|folha de pagamento|pagamento de salario|proventos/.test(texto)) return sugerir('ganho', 'Salário')
    if (/rendimento|cashback/.test(texto)) return sugerir('ganho', 'Renda extra')
    return sugerir('ganho', 'Outros')
  }
  return sugerir('gasto', categoriaDoGasto(descricao))
}

/** Hash curto e estável (FNV-1a), para o id de um movimento ser sempre o mesmo. */
function hash(texto: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36)
}

const camposDe = ({ id: _id, fixoId: _fixoId, parcela: _parcela, ...campos }: Lancamento): CamposLancamento => campos

type Comparavel = Pick<CamposLancamento, 'tipo' | 'valor' | 'data'>

/** Data e valor com sinal: um gasto não se confunde com um ganho de mesmo valor. */
const chaveDe = (campos: Comparavel) => `${campos.data}|${valorComSinal(campos)}`

/** Conta quantas vezes cada par data + valor aparece. */
function contarParecidos(lista: Comparavel[]): Map<string, number> {
  const contagem = new Map<string, number>()
  for (const campos of lista) {
    const chave = chaveDe(campos)
    contagem.set(chave, (contagem.get(chave) ?? 0) + 1)
  }
  return contagem
}

/** Usa uma ocorrência do par data + valor, se houver. */
function consumir(contagem: Map<string, number>, chave: string): boolean {
  const restantes = contagem.get(chave) ?? 0
  if (restantes > 0) contagem.set(chave, restantes - 1)
  return restantes > 0
}

/** Parcela já lançada à mão. O banco pode arredondar os centavos de outro jeito e usar outra data. */
function parcelaLancada({ descricao, valor }: Movimento, existentes: Lancamento[]): Lancamento | undefined {
  const partes = /(\d+)\s*\/\s*(\d+)\s*$/.exec(descricao)
  if (!partes) return undefined
  const [numero, total] = [Number(partes[1]), Number(partes[2])]
  return existentes.find(
    ({ parcela, valor: salvo }) =>
      parcela?.numero === numero && parcela.total === total && Math.abs(salvo - Math.abs(valor)) < total,
  )
}

/**
 * Transforma os movimentos lidos em itens para revisão. Desmarca o que já foi importado,
 * o que já veio em outro arquivo da mesma importação (`doLote`), o que parece já ter sido
 * lançado (mesma data, valor e sentido) e datas futuras. Uma compra do cartão que está salva
 * como conta volta marcada, com os dados que a pessoa já tinha, para passar para o cartão.
 */
export function montarItens(
  movimentos: Movimento[],
  existentes: Lancamento[],
  hoje: string,
  doLote: ItemImportacao[] = [],
): ItemImportacao[] {
  const salvos = new Map(existentes.map((l) => [l.id, l]))
  const idsDoLote = new Set(doLote.map((i) => i.id))
  const categoriaAprendida = aprenderCategorias(existentes)
  const repeticoes = new Map<string, number>()
  const ids = movimentos.map((movimento) => {
    const base = movimento.idExterno
      ? `${movimento.origem}|${movimento.idExterno}`
      : `${movimento.origem}|${movimento.data}|${movimento.valor}|${normalizar(movimento.descricao)}`
    // Duas compras iguais no mesmo dia são diferentes: a ordem no arquivo as separa.
    const vez = repeticoes.get(base) ?? 0
    repeticoes.set(base, vez + 1)
    return `imp-${hash(`${base}|${vez}`)}`
  })

  // O que já corresponde a um movimento deste arquivo pelo id não conta como parecido com outro.
  const idsDoArquivo = new Set(ids)
  const parecidosSalvos = contarParecidos(existentes.filter((l) => !idsDoArquivo.has(l.id)))
  const parecidosDoLote = contarParecidos(
    doLote.filter((i) => i.incluir && !idsDoArquivo.has(i.id)).map((i) => i.campos),
  )

  return movimentos.map((movimento, posicao) => {
    const id = ids[posicao]!

    const sugestao = classificar(movimento)
    const nome = nomeCurto(movimento.descricao)
    const valor = Math.abs(movimento.valor)
    const salvo = salvos.get(id)
    const mudaParaCartao = salvo !== undefined && passaParaCartao(salvo, movimento.origem)
    const campos: CamposLancamento = mudaParaCartao ? { ...camposDe(salvo), pagamento: 'cartao' } : {
      tipo: sugestao.tipo,
      pagamento: pagamentoValido(sugestao.tipo, movimento.origem),
      nome,
      valor,
      categoria:
        (sugestao.tipo === 'gasto' && categoriaAprendida(nome, movimento.descricao)) || sugestao.categoria,
      data: movimento.data,
      observacao: nome === movimento.descricao ? '' : movimento.descricao.slice(0, TAMANHO_OBSERVACAO),
    }

    const chave = chaveDe(campos)
    let bloqueio: string | null = null
    if (idsDoLote.has(id)) bloqueio = 'Também está em outro arquivo desta importação.'
    else if (mudaParaCartao) return { id, campos, incluir: true, aviso: 'Já importado. Vai sair do caixa e passar para a fatura.' }
    else if (salvo) bloqueio = 'Já importado antes.'
    else if (movimento.data > hoje) bloqueio = 'Data no futuro.'
    else if (movimento.origem === 'cartao' && parcelaLancada(movimento, existentes)) {
      bloqueio = 'Esta parcela já foi lançada.'
    } else if (sugestao.incluir && consumir(parecidosSalvos, chave)) {
      bloqueio = 'Já existe um lançamento com esta data e valor.'
    } else if (sugestao.incluir && consumir(parecidosDoLote, chave)) {
      bloqueio = 'Outro arquivo desta importação tem um lançamento com esta data e valor.'
    }
    if (bloqueio) return { id, campos, incluir: false, aviso: bloqueio }
    // Continua marcado: se só esta conta é registrada aqui, o dinheiro de fato entrou ou saiu.
    const aviso = movimento.entreContas && sugestao.incluir
      ? 'Transferência entre contas suas. Desmarque se a outra conta também é registrada aqui.'
      : sugestao.aviso
    return { id, campos, incluir: sugestao.incluir, aviso }
  })
}
