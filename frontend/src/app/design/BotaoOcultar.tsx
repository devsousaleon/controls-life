import { IconButton, SvgIcon, Tooltip } from '@mui/material'
import { movimentoReduzido } from '../../compartilhado/design/movimento'
import { alternarValoresOcultos, useValoresOcultos } from '../../compartilhado/funcionalidades/valoresOcultos'

/** Esconde os valores em dinheiro, para usar o programa perto de outras pessoas. */
export function BotaoOcultar() {
  const ocultos = useValoresOcultos()
  const acao = ocultos ? 'Mostrar valores' : 'Ocultar valores'

  return (
    <Tooltip title={acao}>
      <IconButton aria-label={acao} onClick={() => alternarValoresOcultos(!movimentoReduzido())}>
        <SvgIcon>
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
            <circle className={ocultos ? 'olho__pupila olho__pupila--fechada' : 'olho__pupila'} cx="12" cy="12" r="2.75" />
            <path
              className={ocultos ? 'olho__risco olho__risco--ativo' : 'olho__risco'}
              strokeLinecap="butt"
              pathLength="1"
              d="M4 4l16 16"
            />
          </g>
        </SvgIcon>
      </IconButton>
    </Tooltip>
  )
}
