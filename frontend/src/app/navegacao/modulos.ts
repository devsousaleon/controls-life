import type { ComponentType } from 'react'
import { IconeCalendario, IconeDigital, IconeMoeda } from '../../compartilhado/design/icones'
import type { DadosDoModulo } from '../../compartilhado/funcionalidades/dadosDoModulo'
import { FinancasAvisos, financasDados, FinancasTela, financasVazio } from '../../modulos/financas'
import { PontoAvisos, pontoDados, PontoTela, pontoVazio } from '../../modulos/ponto'
import { RotinaAvisos, rotinaDados, RotinaTela, rotinaVazio, useRotinaPendentes } from '../../modulos/rotina'

export type ModuloId = 'financas' | 'rotina' | 'ponto'

export interface Modulo {
  id: ModuloId
  nome: string
  /** Frase curta mostrada na troca de módulo. */
  descricao: string
  Icone: ComponentType
  Tela: ComponentType
  /** Usado pelo backup. */
  dados: DadosDoModulo
  /** Dados sem nenhum registro, usados para apagar tudo. */
  vazio: object
  /** Hook com o número de pendências, mostrado na troca de módulo. */
  usePendentes?: () => number
  /** Fica sempre montado, para avisar mesmo com outro módulo aberto. */
  Avisos?: ComponentType
}

/** Módulos do sistema, na ordem em que aparecem no combo. O primeiro é o inicial. */
export const modulos: readonly [Modulo, ...Modulo[]] = [
  { id: 'financas', nome: 'Finanças', descricao: 'Ganhos, gastos e investimentos', Icone: IconeMoeda, Tela: FinancasTela, dados: financasDados, vazio: financasVazio, Avisos: FinancasAvisos },
  { id: 'rotina', nome: 'Rotina', descricao: 'Tarefas do dia, da semana e do mês', Icone: IconeCalendario, Tela: RotinaTela, dados: rotinaDados, vazio: rotinaVazio, Avisos: RotinaAvisos, usePendentes: useRotinaPendentes },
  { id: 'ponto', nome: 'Ponto', descricao: 'Batidas e saldo de horas', Icone: IconeDigital, Tela: PontoTela, dados: pontoDados, vazio: pontoVazio, Avisos: PontoAvisos },
]
