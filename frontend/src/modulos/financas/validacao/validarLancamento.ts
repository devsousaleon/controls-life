import { diaValido } from '../../../compartilhado/funcionalidades/tempo'
import { lerDinheiro } from '../dominio/dinheiro'
import { pagamentoValido, type CamposLancamento, type Pagamento, type TipoLancamento } from '../dominio/tipos'

export interface FormularioLancamento {
  tipo: TipoLancamento
  pagamento: Pagamento
  nome: string
  valor: string
  categoria: string
  data: string
  observacao: string
}

export type ErrosLancamento = Partial<Record<keyof FormularioLancamento, string>>

export type ResultadoLancamento =
  | { ok: true; campos: CamposLancamento }
  | { ok: false; erros: ErrosLancamento }

const TAMANHO_NOME = 80
const TAMANHO_OBSERVACAO = 200

/** Valida o que foi digitado no formulário de lançamento. `categorias` são as aceitas para o tipo. */
export function validarLancamento(
  form: FormularioLancamento,
  hoje: string,
  categorias: readonly string[],
): ResultadoLancamento {
  const erros: ErrosLancamento = {}
  const nome = form.nome.trim()
  const observacao = form.observacao.trim()
  const valor = lerDinheiro(form.valor)

  if (valor === null) erros.valor = 'Informe um valor, como 58,90.'
  else if (valor === 0) erros.valor = 'Informe um valor maior que zero.'

  if (!nome) erros.nome = 'Informe uma descrição.'
  else if (nome.length > TAMANHO_NOME) erros.nome = `Use até ${TAMANHO_NOME} caracteres.`

  if (!categorias.includes(form.categoria)) erros.categoria = 'Escolha uma categoria.'

  if (!diaValido(form.data)) erros.data = 'Informe uma data válida.'
  else if (form.data > hoje) erros.data = 'Escolha hoje ou um dia anterior.'

  if (observacao.length > TAMANHO_OBSERVACAO) {
    erros.observacao = `Use até ${TAMANHO_OBSERVACAO} caracteres.`
  }

  if (valor === null || Object.keys(erros).length) return { ok: false, erros }
  return {
    ok: true,
    campos: {
      tipo: form.tipo,
      pagamento: pagamentoValido(form.tipo, form.pagamento),
      nome,
      valor,
      categoria: form.categoria,
      data: form.data,
      observacao,
    },
  }
}
