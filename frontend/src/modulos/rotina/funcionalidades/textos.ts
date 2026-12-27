import { dataDaChave, formatarHorario, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import { progresso, repete, type Momento, type Ocorrencia } from '../dominio/agenda'
import type { LembreteTarefa } from '../dominio/lembretes'
import type { CamposTarefa, CorCategoria, Tarefa } from '../dominio/tipos'

/** Cores das categorias, legíveis como marca nos temas claro e escuro. */
export const CORES: Record<CorCategoria, { nome: string; valor: string }> = {
  verde: { nome: 'Verde', valor: '#2fa274' },
  azul: { nome: 'Azul', valor: '#4f86e0' },
  roxo: { nome: 'Roxo', valor: '#9170dc' },
  rosa: { nome: 'Rosa', valor: '#d65c8f' },
  laranja: { nome: 'Laranja', valor: '#d9703f' },
  amarelo: { nome: 'Amarelo', valor: '#c08d1c' },
}

export const MOMENTOS: Record<Momento, string> = {
  iniciada: 'Em andamento',
  concluida: 'Concluída',
  pulada: 'Pulada',
  agora: 'Agora',
  atrasada: 'Atrasada',
  'nao-feita': 'Não feita',
  'a-fazer': 'A fazer',
}

/** Dias da semana na ordem do calendário, com o número usado pelo JavaScript. */
export const DIAS_SEMANA = [
  { dia: 1, curto: 'Seg', nome: 'Segunda' },
  { dia: 2, curto: 'Ter', nome: 'Terça' },
  { dia: 3, curto: 'Qua', nome: 'Quarta' },
  { dia: 4, curto: 'Qui', nome: 'Quinta' },
  { dia: 5, curto: 'Sex', nome: 'Sexta' },
  { dia: 6, curto: 'Sáb', nome: 'Sábado' },
  { dia: 0, curto: 'Dom', nome: 'Domingo' },
]

export function horarioDaTarefa({ inicio, fim }: Pick<Tarefa, 'inicio' | 'fim'>): string {
  if (inicio === null) return 'Sem horário'
  return fim === null
    ? formatarHorario(inicio)
    : `${formatarHorario(inicio)} às ${formatarHorario(fim)}`
}

const diaCurto = (chave: string) =>
  dataDaChave(chave).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })

/** Ex.: "Seg, Qua, até 30 de jan. de 2027". Vazio se a tarefa acontece uma vez. */
export function textoDaRepeticao(tarefa: CamposTarefa): string {
  if (!repete(tarefa)) return ''
  const { cadencia, diasSemana, ate } = tarefa
  let texto: string
  if (cadencia?.tipo === 'mensal') texto = `Todo dia ${cadencia.dia}`
  else if (cadencia) texto = cadencia.dias === 1 ? 'Todos os dias' : `A cada ${cadencia.dias} dias`
  else if (diasSemana.length === 7) texto = 'Todos os dias'
  else texto = DIAS_SEMANA.filter(({ dia }) => diasSemana.includes(dia)).map(({ curto }) => curto).join(', ')
  return ate ? `${texto}, até ${diaCurto(somarDias(ate, -1))}` : texto
}

export function textoDoProgresso(ocorrencias: Ocorrencia[]): string {
  const { total, concluidas } = progresso(ocorrencias)
  if (total === 0) return 'Nenhuma tarefa'
  return `${concluidas} de ${total} ${total === 1 ? 'concluída' : 'concluídas'}`
}

export function textoDoLembrete({ tipo, tarefa, inicio }: LembreteTarefa) {
  return tipo === 'antes'
    ? { titulo: `${tarefa.nome} às ${formatarHorario(inicio)}`, texto: 'Começa em poucos minutos.' }
    : { titulo: `Agora: ${tarefa.nome}`, texto: horarioDaTarefa(tarefa) }
}
