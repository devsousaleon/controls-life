import { criarStore, type Repositorio } from '../../../compartilhado/funcionalidades/criarStore'
import type { Agora } from '../../../compartilhado/funcionalidades/useAgora'
import { depoisDeTudo, emTrabalho, pausaAberta, proximaEtapa, turnoAtual } from '../dominio/jornada'
import type {
  Compensacao,
  DadosPonto,
  DiaDePonto,
  Etapa,
  Jornada,
  PreferenciasAviso,
} from '../dominio/tipos'

/** Casos de uso do Ponto. Recebe o repositório, então não depende de onde os dados ficam. */
export function criarPontoStore(repositorio: Repositorio<DadosPonto>) {
  const { obter, assinar, atualizar } = criarStore(repositorio)

  /** Grava vários dias de uma vez; com null, remove. */
  function salvarDias(mudancas: Record<string, DiaDePonto | null>) {
    const dias = { ...obter().dias }
    for (const [data, dia] of Object.entries(mudancas)) {
      if (dia) dias[data] = dia
      else delete dias[data]
    }
    atualizar({ dias })
  }
  const salvarDia = (data: string, dia: DiaDePonto | null) => salvarDias({ [data]: dia })

  return {
    obter,
    assinar,
    /** Troca todos os dados, ao restaurar um backup. */
    substituir: (dados: DadosPonto) => atualizar(dados),
    salvarDia,
    salvarDias,
    /**
     * Bate o ponto da próxima etapa, ou a saída direta de quem não vai almoçar. Devolve a etapa, ou
     * null se não for possível agora.
     */
    registrar(agora: Agora, semAlmoco = false): Etapa | null {
      const { data, dia, plano, minutos } = turnoAtual(obter(), agora)
      const proxima = proximaEtapa(dia, plano)
      if (!proxima || pausaAberta(dia) || !depoisDeTudo(dia, minutos)) return null
      const etapa = semAlmoco && proxima === 'almoco' ? 'saida' : proxima
      const novo = { ...dia, [etapa]: minutos }
      // Quem bate a entrada depois de marcar falta veio trabalhar.
      if (novo.tipo === 'falta') delete novo.tipo
      salvarDia(data, novo)
      return etapa
    },
    /** Começa ou termina uma pausa. Devolve o que fez, ou null se não for possível agora. */
    alternarPausa(agora: Agora): 'inicio' | 'fim' | null {
      const { data, dia, minutos } = turnoAtual(obter(), agora)
      if (!emTrabalho(dia) || !depoisDeTudo(dia, minutos)) return null
      const pausas = dia.pausas ?? []
      const aberta = pausaAberta(dia)
      salvarDia(data, {
        ...dia,
        pausas: aberta
          ? pausas.map((p) => (p === aberta ? { ...p, fim: minutos } : p))
          : [...pausas, { inicio: minutos }],
      })
      return aberta ? 'fim' : 'inicio'
    },
    /** A nova jornada substitui as que começariam a partir da mesma data. */
    salvarJornada(jornada: Jornada) {
      const anteriores = obter().jornadas.filter(({ desde }) => desde < jornada.desde)
      atualizar({ jornadas: [...anteriores, jornada] })
    },
    definirJornadas: (jornadas: Jornada[]) => atualizar({ jornadas }),
    definirSaldoInicial: (inicial: number) => atualizar({ banco: { ...obter().banco, inicial } }),
    adicionarCompensacao(nova: Compensacao) {
      const { banco } = obter()
      const compensacoes = [...banco.compensacoes, nova].sort((a, b) => a.data.localeCompare(b.data))
      atualizar({ banco: { ...banco, compensacoes } })
    },
    removerCompensacao(id: string) {
      const { banco } = obter()
      atualizar({ banco: { ...banco, compensacoes: banco.compensacoes.filter((c) => c.id !== id) } })
    },
    alterarPreferencias(mudanca: Partial<PreferenciasAviso>) {
      atualizar({ preferencias: { ...obter().preferencias, ...mudanca } })
    },
    adiarAviso(chave: string, ate: number) {
      atualizar({ adiamento: { chave, ate } })
    },
    marcarAvisoEnviado(id: string) {
      atualizar({ avisosEnviados: [...obter().avisosEnviados, id].slice(-20) })
    },
  }
}
