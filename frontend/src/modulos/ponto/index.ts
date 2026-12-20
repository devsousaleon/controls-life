import { lazy } from 'react'

export { pontoDados } from './composicao'
/** Dados de quem ainda não registrou nada; usados para apagar tudo. */
export { DADOS_INICIAIS as pontoVazio } from './dominio/tipos'
export { PontoAvisos } from './design/PontoAvisos'

/** A tela é baixada só quando o módulo é aberto, para o app abrir mais rápido. */
export const PontoTela = lazy(() => import('./design/PontoTela').then((m) => ({ default: m.PontoTela })))
