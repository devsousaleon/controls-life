import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { intervaloAnterior, intervaloDoMes, lancamentosEntre } from '../dominio/periodo'
import { proximasDoMes } from '../dominio/previsao'
import { resumir, saldosAtuais } from '../dominio/resumo'
import { nomeDoAnterior, textoDaComparacao } from '../funcionalidades/textos'
import { useFinancas, useLancarFixos } from '../funcionalidades/useFinancas'
import { useReais } from '../funcionalidades/useReais'
import { LancamentoDialog } from './componentes/LancamentoDialog'
import { ProximasContas } from './componentes/ProximasContas'

/** Cartão das finanças na tela Hoje. */
export function FinancasResumo() {
  const { dia: hoje } = useAgora()
  const livro = useFinancas()
  const reais = useReais()
  useLancarFixos(hoje)
  const [criando, setCriando] = useState(false)

  const mes = intervaloDoMes(hoje.slice(0, 7))
  const anterior = intervaloAnterior('mensal', mes, hoje)
  const gastos = resumir(lancamentosEntre(livro.lancamentos, mes)).gastos
  const gastosAntes = resumir(lancamentosEntre(livro.lancamentos, anterior)).gastos
  const previstas = proximasDoMes(livro, hoje)

  return (
    <>
      <Typography color="textSecondary">Em caixa</Typography>
      <Typography sx={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.3, overflowWrap: 'anywhere' }}>
        {reais(saldosAtuais(livro).caixa)}
      </Typography>
      <Typography sx={{ mt: 1 }}>{reais(gastos)} gastos no mês</Typography>
      <Typography variant="body2" color="textSecondary">
        {textoDaComparacao(gastos, gastosAntes, nomeDoAnterior('mensal', anterior, hoje < mes.fim))}
      </Typography>
      {previstas.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography sx={{ fontWeight: 600, mb: 1 }}>Ainda este mês</Typography>
          <ProximasContas livro={livro} previstas={previstas} />
        </Box>
      )}
      <Button variant="contained" sx={{ mt: 2 }} onClick={() => setCriando(true)}>
        Novo lançamento
      </Button>
      {criando && <LancamentoDialog hoje={hoje} aoFechar={() => setCriando(false)} />}
    </>
  )
}
