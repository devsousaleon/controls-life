import { useEffect, useState } from 'react'
import { IconButton, SvgIcon, Tooltip } from '@mui/material'
import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { programa } from '../../../compartilhado/infraestrutura/programa'
import { ConfiguracoesDialog } from './ConfiguracoesDialog'

/** Só aparece no programa desktop: no navegador não há pasta para escolher. */
export function BotaoConfiguracoes() {
  const [aberta, setAberta] = useState(false)
  const local = programa()?.local

  useEffect(() => {
    void local?.aviso().then((aviso) => aviso && mostrarRetorno(aviso.texto))
  }, [local])

  if (!local) return null
  return (
    <>
      <Tooltip title="Configurações">
        <IconButton aria-label="Configurações" onClick={() => setAberta(true)}>
          <SvgIcon>
            <path
              d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </SvgIcon>
        </IconButton>
      </Tooltip>
      {aberta && <ConfiguracoesDialog local={local} aoFechar={() => setAberta(false)} />}
    </>
  )
}
