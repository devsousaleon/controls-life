import { useState } from 'react'
import { Alert, Button, Typography } from '@mui/material'
import { programa } from '../infraestrutura/programa'
import { pedirPermissao, permissaoNotificacao } from '../infraestrutura/notificacaoNavegador'

/** Pede a permissão de notificações e explica quando elas não estão disponíveis. */
export function PermissaoNotificacoes() {
  const [permissao, setPermissao] = useState(permissaoNotificacao)

  return (
    <>
      {permissao === 'default' && (
        <Alert
          severity="info"
          sx={{ mt: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={async () => setPermissao(await pedirPermissao())}
            >
              Permitir
            </Button>
          }
        >
          Permita as notificações para ser avisado enquanto usa outros programas.
        </Alert>
      )}
      {permissao === 'denied' && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          As notificações estão bloqueadas. Libere nas permissões deste site, no navegador.
        </Alert>
      )}
      {permissao === 'indisponivel' && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          Este navegador não oferece notificações. Os avisos aparecem só dentro do app.
        </Alert>
      )}
      <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
        {programa()
          ? 'Os avisos funcionam com o Controls Life aberto, minimizado ou na bandeja do Windows.'
          : 'Os avisos funcionam com o Controls Life aberto em uma aba do navegador.'}
      </Typography>
    </>
  )
}
