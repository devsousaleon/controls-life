import { diaValido } from '../../../compartilhado/funcionalidades/tempo'
import { ehHorario, ehObjeto, textos } from '../../../compartilhado/funcionalidades/tipos'
import {
  CORES_CATEGORIA,
  DADOS_INICIAIS,
  type Cadencia,
  type Categoria,
  type DadosRotina,
  type Pausa,
  type PorDia,
  type Rotina,
  type Situacao,
  type Subtarefa,
  type Tarefa,
} from '../dominio/tipos'

const ehDia = (v: unknown): v is string => typeof v === 'string' && diaValido(v)
const ehDiaDaSemana = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6
const ehSituacao = (v: unknown): v is Situacao =>
  v === 'iniciada' || v === 'concluida' || v === 'pulada'

const ehInteiro = (v: unknown, minimo: number, maximo: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= minimo && v <= maximo
const texto = (v: unknown) => (typeof v === 'string' ? v : null)

type Objeto = Record<string, unknown>

/** Lê os itens válidos de uma lista e ignora o resto. */
function lista<T>(v: unknown, ler: (item: Objeto) => T | null): T[] {
  if (!Array.isArray(v)) return []
  return v.filter(ehObjeto).flatMap((item) => {
    const lido = ler(item)
    return lido === null ? [] : [lido]
  })
}

function lerCadencia(v: unknown): Cadencia | null {
  if (!ehObjeto(v)) return null
  if (v.tipo === 'mensal' && ehInteiro(v.dia, 1, 31)) return { tipo: 'mensal', dia: v.dia }
  if (v.tipo === 'intervalo' && ehInteiro(v.dias, 1, 365)) return { tipo: 'intervalo', dias: v.dias }
  return null
}

const lerSubtarefa = ({ id, nome }: Objeto): Subtarefa | null =>
  typeof id === 'string' && typeof nome === 'string' ? { id, nome } : null

/** De `cadencia` em diante os campos são opcionais, para ler saves de versões anteriores. */
function lerTarefa(v: unknown): Tarefa | null {
  if (!ehObjeto(v)) return null
  const { id, nome, data, inicio, fim, diasSemana, ate, excecoes } = v
  if (typeof id !== 'string' || typeof nome !== 'string' || !ehDia(data)) return null
  if (inicio !== null && !ehHorario(inicio)) return null
  if (fim !== null && !ehHorario(fim)) return null
  if (ate !== null && !ehDia(ate)) return null
  if (!Array.isArray(diasSemana) || !diasSemana.every(ehDiaDaSemana)) return null
  const cadencia = lerCadencia(v.cadencia)
  // Ignorar uma repetição ilegível mudaria a agenda sem a pessoa saber.
  if (v.cadencia != null && !cadencia) return null
  return {
    id,
    nome,
    data,
    inicio,
    fim,
    diasSemana,
    ate,
    excecoes: textos(excecoes),
    cadencia,
    categoriaId: texto(v.categoriaId),
    rotinaId: texto(v.rotinaId),
    lembrar: v.lembrar !== false,
    notas: texto(v.notas) ?? '',
    subtarefas: lista(v.subtarefas, lerSubtarefa),
  }
}

const lerPausa = ({ de, ate }: Objeto): Pausa | null =>
  ehDia(de) && (ate === null || ehDia(ate)) ? { de, ate } : null

const lerRotina = ({ id, nome, pausas, removida }: Objeto): Rotina | null =>
  typeof id === 'string' && typeof nome === 'string'
    ? { id, nome, pausas: lista(pausas, lerPausa), removida: removida === true }
    : null

const lerCategoria = ({ id, nome, cor }: Objeto): Categoria | null =>
  typeof id === 'string' && typeof nome === 'string'
    ? { id, nome, cor: CORES_CATEGORIA.find((c) => c === cor) ?? CORES_CATEGORIA[0] }
    : null

function lerPorDia<T>(v: unknown, ler: (registro: unknown) => T | null): PorDia<T> {
  if (!ehObjeto(v)) return {}
  const porDia: PorDia<T> = {}
  for (const [data, doDia] of Object.entries(v)) {
    if (!ehObjeto(doDia)) continue
    const validos = Object.entries(doDia).flatMap<[string, T]>(([id, registro]) => {
      const lido = ler(registro)
      return lido === null ? [] : [[id, lido]]
    })
    if (validos.length) porDia[data] = Object.fromEntries(validos)
  }
  return porDia
}

const lerSituacao = (v: unknown) => (ehSituacao(v) ? v : null)
const lerFeitas = (v: unknown) => (textos(v).length ? textos(v) : null)

/** Confere os dados lidos do armazenamento. Devolve null se alguma tarefa estiver corrompida. */
export function validarDados(valor: unknown): DadosRotina | null {
  if (!ehObjeto(valor) || !Array.isArray(valor.tarefas)) return null
  const tarefas = valor.tarefas.map(lerTarefa)
  if (!tarefas.every((t) => t !== null)) return null

  const p = ehObjeto(valor.preferencias) ? valor.preferencias : {}
  const padrao = DADOS_INICIAIS.preferencias
  const opcao = (v: unknown, inicial: boolean) => (typeof v === 'boolean' ? v : inicial)
  const minutos = (v: unknown, inicial: number) => (ehInteiro(v, 1, 120) ? v : inicial)
  const adiamentos = ehObjeto(valor.adiamentos) ? Object.entries(valor.adiamentos) : []

  return {
    tarefas,
    situacoes: lerPorDia(valor.situacoes, lerSituacao),
    subtarefasFeitas: lerPorDia(valor.subtarefasFeitas, lerFeitas),
    rotinas: lista(valor.rotinas, lerRotina),
    categorias: Array.isArray(valor.categorias)
      ? lista(valor.categorias, lerCategoria)
      : DADOS_INICIAIS.categorias,
    preferencias: {
      naHora: opcao(p.naHora, padrao.naHora),
      antes: opcao(p.antes, padrao.antes),
      resumo: opcao(p.resumo, padrao.resumo),
      antecedencia: minutos(p.antecedencia, padrao.antecedencia),
      adiar: minutos(p.adiar, padrao.adiar),
      horaResumo: ehHorario(p.horaResumo) ? p.horaResumo : padrao.horaResumo,
    },
    adiamentos: Object.fromEntries(
      adiamentos.filter((par): par is [string, number] => typeof par[1] === 'number'),
    ),
    lembretesEnviados: textos(valor.lembretesEnviados),
  }
}
