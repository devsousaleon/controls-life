import { useState } from 'react'
import { Badge, IconButton, SvgIcon, Tooltip } from '@mui/material'
import { desktop } from '../../compartilhado/infraestrutura/desktop'
import { AtualizacaoDialog } from './AtualizacaoDialog'
import { temNovidade, useAtualizacao } from './useAtualizacao'

/** Versão e atualização pelo GitHub. Só aparece no aplicativo para Windows. */
export function BotaoAtualizacao() {
  const estado = useAtualizacao()
  const [aberto, setAberto] = useState(false)
  if (!desktop) return null

  const novidade = temNovidade(estado)
  const titulo = novidade
    ? estado!.message
    : `Atualizações${estado ? ` · versão ${estado.currentVersion}` : ''}`

  return (
    <>
      <Tooltip title={titulo}>
        <IconButton aria-label="Atualizações" onClick={() => setAberto(true)}>
          <Badge color="primary" variant="dot" invisible={!novidade}>
            <SvgIcon>
              <path
                d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12 8.5v5l3 1.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </SvgIcon>
          </Badge>
        </IconButton>
      </Tooltip>
      {aberto && <AtualizacaoDialog aoFechar={() => setAberto(false)} />}
    </>
  )
}
