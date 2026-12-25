import type { ComponentType } from 'react'
import type { DadosDoModulo } from '../../compartilhado/funcionalidades/dadosDoModulo'
import { financasDados, FinancasResumo, FinancasTela, financasVazio } from '../../modulos/financas'
import { PontoAvisos, pontoDados, PontoResumo, PontoTela, pontoVazio } from '../../modulos/ponto'
import { RotinaAvisos, rotinaDados, RotinaResumo, RotinaTela, rotinaVazio } from '../../modulos/rotina'

export type ModuloId = 'financas' | 'rotina' | 'ponto'

export interface Modulo {
  id: ModuloId
  nome: string
  Tela: ComponentType
  /** O que o módulo mostra na tela Hoje. */
  Resumo: ComponentType
  /** Usado pelo backup. */
  dados: DadosDoModulo
  /** Dados sem nenhum registro, usados para apagar tudo. */
  vazio: object
  /** Fica sempre montado, para avisar mesmo com outro módulo aberto. */
  Avisos?: ComponentType
}

/** Módulos do sistema, na ordem em que aparecem no switch, depois da tela Hoje. */
export const modulos: readonly [Modulo, ...Modulo[]] = [
  { id: 'financas', nome: 'Finanças', Tela: FinancasTela, Resumo: FinancasResumo, dados: financasDados, vazio: financasVazio },
  { id: 'rotina', nome: 'Rotina', Tela: RotinaTela, Resumo: RotinaResumo, dados: rotinaDados, vazio: rotinaVazio, Avisos: RotinaAvisos },
  { id: 'ponto', nome: 'Ponto', Tela: PontoTela, Resumo: PontoResumo, dados: pontoDados, vazio: pontoVazio, Avisos: PontoAvisos },
]
