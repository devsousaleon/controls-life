import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { diasNoIntervalo } from '../../../dominio/periodo'
import { preverFimDoMes } from '../../../dominio/previsao'
import type { Livro } from '../../../dominio/tipos'
import { diaEMes } from '../../../funcionalidades/textos'
import { useReais } from '../../../funcionalidades/useReais'

/** Como o caixa deve terminar o mês, com os fixos que faltam e a fatura. */
export function PrevisaoDoMes({ livro, hoje }: { livro: Livro; hoje: string }) {
  const reais = useReais()
  const { fim, caixa, ganhos, gastos, investido, fatura, final } = preverFimDoMes(livro, hoje)
  const dias = diasNoIntervalo({ inicio: hoje, fim })
  const linhas = [
    { nome: 'Em caixa hoje', valor: caixa, sempre: true },
    { nome: 'Ganhos fixos que faltam', valor: ganhos },
    { nome: 'Gastos fixos que faltam', valor: -gastos },
    { nome: 'Investimentos fixos que faltam', valor: -investido },
    { nome: livro.cartao ? 'Fatura que vence até lá' : 'Fatura em aberto', valor: -fatura },
  ].filter(({ valor, sempre }) => sempre || valor !== 0)

  return (
    <Cartao>
      <Typography variant="h2">Previsão até {diaEMes(fim)}</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>
        Conta só o que já se sabe: os lançamentos de todo mês e a fatura
      </Typography>
      {linhas.map(({ nome, valor }) => (
        <Box key={nome} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.5 }}>
          <Typography color="textSecondary">{nome}</Typography>
          <Typography sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{reais(valor)}</Typography>
        </Box>
      ))}
      <Box
        sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 1, pt: 1.5, borderTop: 1, borderColor: 'divider' }}
      >
        <Typography>Deve restar</Typography>
        <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap', color: final < 0 ? 'error.main' : 'text.primary' }}>
          {reais(final)}
        </Typography>
      </Box>
      <Typography variant="body2" color="textSecondary">
        {final > 0
          ? `Dá ${reais(Math.floor(final / dias))} por dia, contando hoje`
          : final < 0
            ? 'Falta dinheiro para cobrir o que já está previsto'
            : 'Não sobra nada para outros gastos'}
      </Typography>
    </Cartao>
  )
}
