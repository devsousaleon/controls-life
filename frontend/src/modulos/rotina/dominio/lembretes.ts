import { fimEfetivo, tarefasDoDia } from './agenda'
import type { DadosRotina, Tarefa } from './tipos'

/** Tempo mínimo em que um lembrete adiado fica na tela, mesmo depois do fim da tarefa. */
const PERMANENCIA = 10
/** Se o programa só for aberto depois disso, o resumo da manhã já não serve. */
const VALIDADE_RESUMO = 5 * 60

export interface LembreteTarefa {
  /** Muda a cada novo disparo, inclusive depois de adiar. */
  id: string
  /** Identifica a tarefa no dia; é a chave usada para adiar. */
  chave: string
  tipo: 'antes' | 'hora'
  tarefa: Tarefa
  inicio: number
  data: string
}

/** Lembretes que devem estar ativos neste minuto, por ordem de horário. */
export function lembretesAtivos(
  dados: DadosRotina,
  agora: { dia: string; minutos: number },
): LembreteTarefa[] {
  const { preferencias, adiamentos } = dados

  return tarefasDoDia(dados, agora.dia).flatMap<LembreteTarefa>(({ tarefa, data, situacao }) => {
    const { inicio } = tarefa
    if (inicio === null || situacao || !tarefa.lembrar) return []
    const chave = `${data}:${tarefa.id}:${inicio}`
    const base = { chave, tarefa, inicio, data }

    if (agora.minutos < inicio) {
      const perto = agora.minutos >= inicio - preferencias.antecedencia
      return preferencias.antes && perto
        ? [{ ...base, id: `${chave}:antes`, tipo: 'antes' }]
        : []
    }

    const disparo = adiamentos[chave] ?? inicio
    // Depois do fim, a tarefa só aparece como atrasada, sem ficar avisando.
    const limite = Math.max(fimEfetivo(tarefa, inicio), disparo + PERMANENCIA)
    return preferencias.naHora && agora.minutos >= disparo && agora.minutos < limite
      ? [{ ...base, id: `${chave}:hora:${disparo}`, tipo: 'hora' }]
      : []
  })
}

/** Resumo enviado uma vez por dia, pela manhã. Null se não for o momento ou não houver tarefas. */
export function resumoDaManha(
  dados: DadosRotina,
  agora: { dia: string; minutos: number },
): { id: string; nomes: string[] } | null {
  const { resumo, horaResumo } = dados.preferencias
  const noHorario = agora.minutos >= horaResumo && agora.minutos < horaResumo + VALIDADE_RESUMO
  if (!resumo || !noHorario) return null
  const nomes = tarefasDoDia(dados, agora.dia)
    .filter((o) => o.situacao === null)
    .map((o) => o.tarefa.nome)
  return nomes.length ? { id: `${agora.dia}:resumo`, nomes } : null
}
