import { useState } from 'react'
import { IconButton, SvgIcon, Tooltip } from '@mui/material'
import { ApagarDadosDialog } from '../../limpeza/design/ApagarDadosDialog'
import { BackupDialog } from './BackupDialog'

export function BotaoBackup() {
  const [janela, setJanela] = useState<'backup' | 'apagar' | null>(null)

  return (
    <>
      <Tooltip title="Backup">
        <IconButton aria-label="Backup" onClick={() => setJanela('backup')}>
          <SvgIcon>
            <path
              d="M12 3v11M7.5 9.5 12 14l4.5-4.5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </SvgIcon>
        </IconButton>
      </Tooltip>
      {janela === 'backup' && (
        <BackupDialog aoFechar={() => setJanela(null)} aoApagarDados={() => setJanela('apagar')} />
      )}
      {janela === 'apagar' && <ApagarDadosDialog aoFechar={() => setJanela(null)} />}
    </>
  )
}
