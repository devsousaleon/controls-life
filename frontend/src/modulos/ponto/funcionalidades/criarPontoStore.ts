import { criarStore, type Repositorio } from '../../../compartilhado/funcionalidades/criarStore'
import type { Agora } from '../../../compartilhado/funcionalidades/useAgora'
import { podeRegistrar, proximaEtapa } from '../dominio/jornada'
import type { DadosPonto, DiaDePonto, Etapa, PreferenciasAviso } from '../dominio/tipos'

/** Casos de uso do Ponto. Recebe o repositório, então não depende de onde os dados ficam. */
export function criarPontoStore(repositorio: Repositorio<DadosPonto>) {
  const { obter, assinar, atualizar } = criarStore(repositorio)

  /** Grava o dia; com null, remove. */
  function salvarDia(data: string, dia: DiaDePonto | null) {
    const dias = { ...obter().dias }
    if (dia) dias[data] = dia
    else delete dias[data]
    atualizar({ dias })
  }

  return {
    obter,
    assinar,
    /** Troca todos os dados, ao restaurar um backup. */
    substituir: (dados: DadosPonto) => atualizar(dados),
    salvarDia,
    /** Bate o ponto da próxima etapa. Devolve a etapa, ou null se não for possível agora. */
    registrar({ dia: data, minutos }: Agora): Etapa | null {
      const dia = obter().dias[data] ?? {}
      const etapa = proximaEtapa(dia)
      if (!etapa || !podeRegistrar(dia, minutos)) return null
      salvarDia(data, { ...dia, [etapa]: minutos })
      return etapa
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
