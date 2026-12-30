import { somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { saldosAtuais } from './resumo'
import {
  pagamentoValido,
  type CamposLancamento,
  type Lancamento,
  type LancamentoFixo,
  type Livro,
  type Pagamento,
  type Saldos,
} from './tipos'

/** Data do lançamento fixo em um mês; dia 31 vira o último dia dos meses mais curtos. */
export function dataNoMes(mes: string, dia: number): string {
  const [ano = 0, numero = 1] = mes.split('-').map(Number)
  const ultimo = new Date(ano, numero, 0).getDate()
  return `${mes}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`
}

/** Cria os lançamentos fixos que já venceram até hoje. Pode ser chamada quantas vezes for preciso. */
export function lancarFixos(livro: Livro, hoje: string): Livro {
  const existentes = new Set(livro.lancamentos.map((l) => l.id))
  const novos: Livro['lancamentos'] = []

  const fixos = livro.fixos.map((fixo) => {
    const { id: fixoId, dia, ultimoMes: inicio, ...campos } = fixo
    let ultimoMes = inicio
    for (;;) {
      const mes = somarMeses(ultimoMes, 1)
      const data = dataNoMes(mes, dia)
      if (data > hoje) break
      // O id vem do mês, então duas abas abertas não geram o mesmo lançamento em dobro.
      const id = `${fixoId}:${mes}`
      if (!existentes.has(id)) novos.push({ ...campos, id, data, fixoId })
      ultimoMes = mes
    }
    return ultimoMes === inicio ? fixo : { ...fixo, ultimoMes }
  })

  return fixos.some((fixo, i) => fixo !== livro.fixos[i])
    ? { ...livro, fixos, lancamentos: [...livro.lancamentos, ...novos] }
    : livro
}

function criarFixo(id: string, campos: CamposLancamento, ultimoMes: string): LancamentoFixo {
  const { data, ...resto } = campos
  return { ...resto, id, dia: Number(data.slice(8)), ultimoMes }
}

export interface OpcoesSalvar {
  id: string
  hoje: string
  /** Repetir todo mês ou, se já for fixo, levar a mudança para os próximos meses. */
  mensal: boolean
}

export function adicionar(livro: Livro, campos: CamposLancamento, opcoes: OpcoesSalvar): Livro {
  const { id, hoje, mensal } = opcoes
  if (!mensal) {
    return { ...livro, lancamentos: [...livro.lancamentos, { ...campos, id, fixoId: null }] }
  }
  const mesAnterior = somarMeses(campos.data.slice(0, 7), -1)
  return lancarFixos({ ...livro, fixos: [...livro.fixos, criarFixo(id, campos, mesAnterior)] }, hoje)
}

export function editar(
  livro: Livro,
  alvo: string,
  campos: CamposLancamento,
  opcoes: OpcoesSalvar,
): Livro {
  const atual = livro.lancamentos.find((l) => l.id === alvo)
  if (!atual) return livro
  const fixo = livro.fixos.find((f) => f.id === atual.fixoId)
  const criaFixo = opcoes.mensal && !fixo

  const lancamentos = livro.lancamentos.map((l) =>
    l.id === alvo ? { ...l, ...campos, fixoId: criaFixo ? opcoes.id : l.fixoId } : l,
  )
  if (!opcoes.mensal) return { ...livro, lancamentos }

  const fixos = fixo
    ? livro.fixos.map((f) => (f.id === fixo.id ? criarFixo(f.id, campos, f.ultimoMes) : f))
    : [...livro.fixos, criarFixo(opcoes.id, campos, campos.data.slice(0, 7))]
  return lancarFixos({ ...livro, lancamentos, fixos }, opcoes.hoje)
}

export const excluir = (livro: Livro, id: string): Livro => ({
  ...livro,
  lancamentos: livro.lancamentos.filter((l) => l.id !== id),
})

/** Para de repetir; o que já foi lançado continua. */
export const encerrarFixo = (livro: Livro, id: string): Livro => ({
  ...livro,
  fixos: livro.fixos.filter((f) => f.id !== id),
})

/** Faz o caixa e o investido baterem com o informado, sem contar como ganho nem como gasto. */
export function ajustarSaldos(livro: Livro, informado: Saldos): Livro {
  const atual = saldosAtuais(livro)
  return {
    ...livro,
    inicial: {
      caixa: livro.inicial.caixa + informado.caixa - atual.caixa,
      investido: livro.inicial.investido + informado.investido - atual.investido,
    },
  }
}

/** Compra ou estorno salvo como conta que, pelo arquivo do banco, é do cartão. */
export const passaParaCartao = (salvo: Lancamento, pagamento: Pagamento) =>
  pagamento === 'cartao' && salvo.pagamento === 'conta' && pagamentoValido(salvo.tipo, 'cartao') === 'cartao'

/**
 * Acrescenta lançamentos importados de arquivos do banco. Um id que já existe, ou que se repete
 * entre os arquivos, é a mesma transação e entra uma vez só. A única mudança no que já existe é
 * passar para o cartão o que foi importado antes de haver essa separação.
 */
export function importar(livro: Livro, itens: { id: string; campos: CamposLancamento }[]): Livro {
  const salvos = new Map(livro.lancamentos.map((l) => [l.id, l]))
  const vistos = new Set<string>()
  const novos: Livro['lancamentos'] = []
  const mudados = new Map<string, Lancamento>()
  for (const { id, campos } of itens) {
    if (vistos.has(id)) continue
    vistos.add(id)
    const salvo = salvos.get(id)
    if (!salvo) novos.push({ ...campos, id, fixoId: null })
    else if (passaParaCartao(salvo, campos.pagamento)) mudados.set(id, { ...salvo, ...campos })
  }
  if (!novos.length && !mudados.size) return livro
  return { ...livro, lancamentos: [...livro.lancamentos.map((l) => mudados.get(l.id) ?? l), ...novos] }
}
