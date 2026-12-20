import { lazy } from 'react'

export { rotinaDados } from './composicao'
/** Dados de quem ainda não registrou nada; usados para apagar tudo. */
export { DADOS_INICIAIS as rotinaVazio } from './dominio/tipos'
export { RotinaAvisos } from './design/RotinaAvisos'

/** A tela é baixada só quando o módulo é aberto, para o app abrir mais rápido. */
export const RotinaTela = lazy(() => import('./design/RotinaTela').then((m) => ({ default: m.RotinaTela })))
