import type { ComponentType } from 'react'
import { InicioTela } from '../inicio/design/InicioTela'
import { modulos, type ModuloId } from './modulos'

export type PaginaId = 'inicio' | ModuloId

export interface Pagina {
  id: PaginaId
  nome: string
  Tela: ComponentType
}

const inicio: Pagina = { id: 'inicio', nome: 'Hoje', Tela: InicioTela }

/** O que aparece no switch: a tela Hoje, que não guarda dados, e os módulos. A primeira é a inicial. */
export const paginas: readonly [Pagina, ...Pagina[]] = [inicio, ...modulos]
