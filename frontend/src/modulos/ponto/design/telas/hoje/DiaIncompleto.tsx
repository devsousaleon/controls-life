import { useState } from 'react'
import { Alert, Button } from '@mui/material'
import { dataDaChave, formatarData, somarDias } from '../../../../../compartilhado/funcionalidades/tempo'
import { diasSemSaida } from '../../../dominio/resumo'
import { usePonto } from '../../../funcionalidades/usePonto'
import { RegistroDialog } from '../../componentes/RegistroDialog'

/** Lembra de corrigir dias recentes que ficaram sem saída, porque eles não entram no saldo. */
export function DiaIncompleto({ hoje }: { hoje: string }) {
  const { dias } = usePonto()
  const [corrigindo, setCorrigindo] = useState<string | null>(null)
  const [ultimo, ...outros] = diasSemSaida(dias, hoje)

  const nome =
    ultimo &&
    (ultimo === somarDias(hoje, -1)
      ? 'Ontem'
      : formatarData(dataDaChave(ultimo), { weekday: 'long', day: 'numeric', month: 'long' }))
  const mais =
    outros.length === 0 ? '' : outros.length === 1 ? ' Há mais 1 dia assim.' : ` Há mais ${outros.length} dias assim.`

  return (
    <>
      {ultimo && (
        <Alert
          severity="warning"
          sx={{ borderRadius: '14px', alignItems: 'center' }}
          action={
            <Button color="inherit" onClick={() => setCorrigindo(ultimo)}>
              Corrigir
            </Button>
          }
        >
          {nome} ficou sem saída e está fora do seu saldo.{mais}
        </Alert>
      )}
      {corrigindo && <RegistroDialog dataInicial={corrigindo} aoFechar={() => setCorrigindo(null)} />}
    </>
  )
}
