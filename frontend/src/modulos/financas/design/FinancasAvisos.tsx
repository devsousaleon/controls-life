import { useState } from 'react'
import { Button } from '@mui/material'
import { CartaoAviso } from '../../../compartilhado/design/CartaoAviso'
import { useLembreteFatura } from '../funcionalidades/useLembreteFatura'
import { LancamentoDialog } from './componentes/LancamentoDialog'

/** Lembrete do vencimento da fatura. Fica ativo em qualquer módulo do sistema. */
export function FinancasAvisos() {
  const { hoje, lembrete, dispensar } = useLembreteFatura()
  /** Valor da fatura que está sendo paga. */
  const [pagando, setPagando] = useState<number | null>(null)

  if (pagando !== null) {
    return (
      <LancamentoDialog hoje={hoje} dataInicial={hoje} faturaAPagar={pagando} aoFechar={() => setPagando(null)} />
    )
  }
  if (!lembrete) return null

  return (
    <CartaoAviso
      titulo={lembrete.titulo}
      texto={lembrete.texto}
      acoes={
        <>
          <Button variant="contained" onClick={() => setPagando(lembrete.valor)}>
            Já paguei
          </Button>
          <Button onClick={() => dispensar(lembrete.id)}>Dispensar</Button>
        </>
      }
    />
  )
}
