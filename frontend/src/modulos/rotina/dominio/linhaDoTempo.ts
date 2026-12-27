import { fimEfetivo, type Ocorrencia } from './agenda'

const FIM_DO_DIA = 1440
/** Arrastar encaixa neste intervalo, em minutos. */
export const PASSO = 15

/** Tarefas curtas ocupam pelo menos este tempo na tela, para dar para ler o nome. */
export const MINIMO_VISIVEL = 20

export interface Bloco {
  ocorrencia: Ocorrencia
  inicio: number
  fim: number
  /** Posição entre os blocos que dividem o mesmo horário. */
  coluna: number
  colunas: number
  /** Outra tarefa ainda válida acontece ao mesmo tempo. */
  conflito: boolean
}

/** Distribui as tarefas com horário em colunas, para as que se cruzam ficarem lado a lado. */
export function distribuir(ocorrencias: Ocorrencia[]): Bloco[] {
  const blocos = ocorrencias
    .flatMap<Bloco>((ocorrencia) => {
      const { inicio } = ocorrencia.tarefa
      if (inicio === null) return []
      const fim = Math.min(FIM_DO_DIA, fimEfetivo(ocorrencia.tarefa, inicio))
      return [{ ocorrencia, inicio, fim, coluna: 0, colunas: 1, conflito: false }]
    })
    .sort((a, b) => a.inicio - b.inicio || b.fim - a.fim)

  const base = ({ inicio, fim }: Bloco) => Math.max(fim, inicio + MINIMO_VISIVEL)

  let grupo: Bloco[] = []
  let fimDoGrupo = 0
  const fechar = () => {
    const colunas = Math.max(0, ...grupo.map((b) => b.coluna)) + 1
    grupo.forEach((b) => (b.colunas = colunas))
  }
  for (const bloco of blocos) {
    if (bloco.inicio >= fimDoGrupo) {
      fechar()
      grupo = []
    }
    const cruzam = grupo.filter((b) => base(b) > bloco.inicio)
    while (cruzam.some((b) => b.coluna === bloco.coluna)) bloco.coluna++
    if (bloco.ocorrencia.situacao !== 'pulada') {
      for (const outro of cruzam) {
        const juntos = outro.fim > bloco.inicio && outro.ocorrencia.situacao !== 'pulada'
        if (juntos) outro.conflito = bloco.conflito = true
      }
    }
    grupo.push(bloco)
    fimDoGrupo = Math.max(fimDoGrupo, base(bloco))
  }
  fechar()
  return blocos
}

/** Novo horário depois de arrastar, sem mudar a duração nem passar do fim do dia. */
export function deslocar({ inicio, fim, ocorrencia }: Bloco, minutos: number) {
  const { fim: definido } = ocorrencia.tarefa
  const duracao = fim - inicio
  const encaixado = Math.round((inicio + minutos) / PASSO) * PASSO
  const ultimo = Math.floor((FIM_DO_DIA - 1 - (definido === null ? 0 : duracao)) / PASSO) * PASSO
  const novo = Math.max(0, Math.min(ultimo, encaixado))
  return { inicio: novo, fim: definido === null ? null : novo + duracao }
}
