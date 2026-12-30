import { Box, Button } from '@mui/material'
import { Indicador } from '../../../../compartilhado/design/Indicador'
import { separarFaturas } from '../../dominio/cartao'
import { ateODia, faturaEmAberto } from '../../dominio/resumo'
import type { Livro } from '../../dominio/tipos'
import { diaEMes } from '../../funcionalidades/textos'
import { useReais } from '../../funcionalidades/useReais'

interface Props {
  livro: Livro
  /** Mostra como estava no fim deste dia. */
  dia: string
  /** "hoje" ou "em 5 de dez. de 2026". */
  quando: string
  /** Quanto havia em caixa no mesmo dia. */
  caixa: number
  /** Sem as ações, só mostra os valores (dias que já passaram). */
  acoes?: { aoPagar: (valor: number) => void; aoAbrirDatas: () => void }
}

export function IndicadorFatura({ livro, dia, quando, caixa, acoes }: Props) {
  const reais = useReais()
  const total = faturaEmAberto(ateODia(livro.lancamentos, dia))
  const faturas = livro.cartao && separarFaturas(livro.lancamentos, livro.cartao, dia)
  const fechada = faturas?.fechada.valor ?? 0

  function detalhe(): string {
    if (total < 0) return 'Crédito a seu favor no cartão'
    if (faturas && fechada > 0) {
      const { vencimento } = faturas.fechada
      const verbo = vencimento < dia ? 'venceu' : 'vence'
      return `${fechada === total ? 'Tudo' : reais(fechada)} ${verbo} em ${diaEMes(vencimento)}`
    }
    if (faturas) return `Fecha em ${diaEMes(faturas.atual.fechamento)}, vence em ${diaEMes(faturas.atual.vencimento)}`
    if (total === 0) return 'Nenhuma compra no cartão a pagar'
    // O hífen comum deixaria o sinal numa linha e o valor na outra.
    return `Caixa após pagar: ${reais(caixa - total).replace('-', '−')}`
  }

  return (
    <Indicador
      nome={`Fatura em aberto ${quando}`}
      valor={reais(Math.abs(total))}
      detalhe={detalhe()}
      acao={
        acoes && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1, ml: -0.75 }}>
            {total > 0 && (
              <Button size="small" onClick={() => acoes.aoPagar(fechada || total)}>
                Pagar fatura
              </Button>
            )}
            <Button size="small" onClick={acoes.aoAbrirDatas}>
              {livro.cartao ? 'Datas' : 'Informar datas'}
            </Button>
          </Box>
        )
      }
    />
  )
}
