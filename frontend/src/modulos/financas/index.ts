import { lazy } from 'react'

export { financasDados } from './composicao'
/** Dados de quem ainda não registrou nada; usados para apagar tudo. */
export { DADOS_INICIAIS as financasVazio } from './dominio/tipos'

/** A tela é baixada só quando o módulo é aberto, para o app abrir mais rápido. */
export const FinancasTela = lazy(() => import('./design/FinancasTela').then((m) => ({ default: m.FinancasTela })))
