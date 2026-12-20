import type { ComponentType } from 'react'
import type { DadosDoModulo } from '../../compartilhado/funcionalidades/dadosDoModulo'
import { financasDados, FinancasTela, financasVazio } from '../../modulos/financas'
import { PontoAvisos, pontoDados, PontoTela, pontoVazio } from '../../modulos/ponto'
import { RotinaAvisos, rotinaDados, RotinaTela, rotinaVazio } from '../../modulos/rotina'

export type ModuloId = 'financas' | 'rotina' | 'ponto'

export interface Modulo {
  id: ModuloId
  nome: string
  Tela: ComponentType
  /** Usado pelo backup. */
  dados: DadosDoModulo
  /** Dados sem nenhum registro, usados para apagar tudo. */
  vazio: object
  /** Fica sempre montado, para avisar mesmo com outro módulo aberto. */
  Avisos?: ComponentType
}

/** Módulos do sistema, na ordem em que aparecem no switch. O primeiro é o inicial. */
export const modulos: readonly [Modulo, ...Modulo[]] = [
  { id: 'financas', nome: 'Finanças', Tela: FinancasTela, dados: financasDados, vazio: financasVazio },
  { id: 'rotina', nome: 'Rotina', Tela: RotinaTela, dados: rotinaDados, vazio: rotinaVazio, Avisos: RotinaAvisos },
  { id: 'ponto', nome: 'Ponto', Tela: PontoTela, dados: pontoDados, vazio: pontoVazio, Avisos: PontoAvisos },
]
