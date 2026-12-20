import { diaValido } from '../../../compartilhado/funcionalidades/tempo'
import { ehHorario, ehObjeto, textos } from '../../../compartilhado/funcionalidades/tipos'
import {
  DADOS_INICIAIS,
  type DadosRotina,
  type Situacao,
  type Situacoes,
  type Tarefa,
} from '../dominio/tipos'

const ehDia = (v: unknown): v is string => typeof v === 'string' && diaValido(v)
const ehDiaDaSemana = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6
const ehSituacao = (v: unknown): v is Situacao =>
  v === 'iniciada' || v === 'concluida' || v === 'pulada'

function lerTarefa(v: unknown): Tarefa | null {
  if (!ehObjeto(v)) return null
  const { id, nome, data, inicio, fim, diasSemana, ate, excecoes } = v
  if (typeof id !== 'string' || typeof nome !== 'string' || !ehDia(data)) return null
  if (inicio !== null && !ehHorario(inicio)) return null
  if (fim !== null && !ehHorario(fim)) return null
  if (ate !== null && !ehDia(ate)) return null
  if (!Array.isArray(diasSemana) || !diasSemana.every(ehDiaDaSemana)) return null
  return { id, nome, data, inicio, fim, diasSemana, ate, excecoes: textos(excecoes) }
}

function lerSituacoes(v: unknown): Situacoes {
  if (!ehObjeto(v)) return {}
  const situacoes: Situacoes = {}
  for (const [data, doDia] of Object.entries(v)) {
    if (!ehObjeto(doDia)) continue
    const validas = Object.entries(doDia).filter((par): par is [string, Situacao] => ehSituacao(par[1]))
    if (validas.length) situacoes[data] = Object.fromEntries(validas)
  }
  return situacoes
}

/** Confere os dados lidos do armazenamento. Devolve null se alguma tarefa estiver corrompida. */
export function validarDados(valor: unknown): DadosRotina | null {
  if (!ehObjeto(valor) || !Array.isArray(valor.tarefas)) return null
  const tarefas = valor.tarefas.map(lerTarefa)
  if (!tarefas.every((t) => t !== null)) return null

  const p = ehObjeto(valor.preferencias) ? valor.preferencias : {}
  const padrao = DADOS_INICIAIS.preferencias
  const opcao = (v: unknown, inicial: boolean) => (typeof v === 'boolean' ? v : inicial)
  const adiamentos = ehObjeto(valor.adiamentos) ? Object.entries(valor.adiamentos) : []

  return {
    tarefas,
    situacoes: lerSituacoes(valor.situacoes),
    preferencias: {
      naHora: opcao(p.naHora, padrao.naHora),
      antes: opcao(p.antes, padrao.antes),
      resumo: opcao(p.resumo, padrao.resumo),
    },
    adiamentos: Object.fromEntries(
      adiamentos.filter((par): par is [string, number] => typeof par[1] === 'number'),
    ),
    lembretesEnviados: textos(valor.lembretesEnviados),
  }
}
