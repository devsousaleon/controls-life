import type { CamposTarefa, Tarefa } from './tipos'

export interface ModeloRotina {
  nome: string
  periodo: string
  diasSemana: number[]
  tarefas: { nome: string; inicio: number; fim: number }[]
}

const h = (horas: number, minutos = 0) => horas * 60 + minutos

export const MODELOS: ModeloRotina[] = [
  {
    nome: 'Dia de trabalho',
    periodo: 'segunda a sexta',
    diasSemana: [1, 2, 3, 4, 5],
    tarefas: [
      { nome: 'Café da manhã', inicio: h(7), fim: h(7, 30) },
      { nome: 'Almoço', inicio: h(12), fim: h(13) },
      { nome: 'Atividade física', inicio: h(18, 30), fim: h(19, 30) },
      { nome: 'Preparar o dia seguinte', inicio: h(22), fim: h(22, 20) },
    ],
  },
  {
    nome: 'Fim de semana',
    periodo: 'sábado e domingo',
    diasSemana: [0, 6],
    tarefas: [
      { nome: 'Arrumar a casa', inicio: h(9), fim: h(10, 30) },
      { nome: 'Tempo livre', inicio: h(15), fim: h(17) },
      { nome: 'Planejar a semana', inicio: h(19), fim: h(19, 30) },
    ],
  },
]

/** Tarefas do modelo que ainda não existem na rotina, para não duplicar ao aplicar de novo. */
export function tarefasQueFaltam(
  modelo: ModeloRotina,
  existentes: Tarefa[],
  hoje: string,
): CamposTarefa[] {
  return modelo.tarefas
    .filter(
      (nova) =>
        !existentes.some(
          (t) => t.nome === nova.nome && t.diasSemana.length > 0 && (t.ate === null || t.ate > hoje),
        ),
    )
    .map((nova) => ({ ...nova, data: hoje, diasSemana: modelo.diasSemana }))
}
