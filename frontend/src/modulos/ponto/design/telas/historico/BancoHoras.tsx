import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { formatarSaldo } from '../../../../../compartilhado/funcionalidades/tempo'
import { calcularBanco } from '../../../dominio/resumo'
import { usePonto } from '../../../funcionalidades/usePonto'
import { BancoDialog } from './BancoDialog'

/** Saldo acumulado até o fim do mês mostrado e o que mudou nele. */
export function BancoHoras({ mes, hoje }: { mes: string; hoje: string }) {
  const { anterior, saldo, compensado, total } = calcularBanco(usePonto(), mes)
  const [aberto, setAberto] = useState(false)
  const partes = [
    { nome: 'Antes deste mês', valor: anterior },
    { nome: 'Saldo do mês', valor: saldo },
    { nome: 'Compensadas ou pagas', valor: -compensado },
  ]

  return (
    <Cartao>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        <Box sx={{ mr: 'auto' }}>
          <Typography color="textSecondary">Banco de horas no fim do mês</Typography>
          <Typography
            component="p"
            sx={{
              fontSize: 'clamp(2rem, 1.5rem + 2vw, 2.75rem)',
              fontWeight: 700,
              lineHeight: 1.3,
              color: total < 0 ? 'error.main' : 'primary.main',
            }}
          >
            {formatarSaldo(total)}
          </Typography>
        </Box>
        <Button variant="outlined" onClick={() => setAberto(true)}>
          Ajustar banco
        </Button>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px 40px', mt: 1.5 }}>
        {partes.map(({ nome, valor }) => (
          <Box key={nome}>
            <Typography variant="body2" color="textSecondary">
              {nome}
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>{formatarSaldo(valor)}</Typography>
          </Box>
        ))}
      </Box>
      {aberto && <BancoDialog hoje={hoje} aoFechar={() => setAberto(false)} />}
    </Cartao>
  )
}
