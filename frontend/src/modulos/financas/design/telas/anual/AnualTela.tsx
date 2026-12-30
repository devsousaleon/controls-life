import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'
import { useDigitacao } from '../../../../../compartilhado/design/digitacao'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave, formatarData } from '../../../../../compartilhado/funcionalidades/tempo'
import { useReais } from '../../../funcionalidades/useReais'
import { resumir, resumoPorMes, type ResumoMes } from '../../../dominio/resumo'
import type { Lancamento } from '../../../dominio/tipos'

import { CORES } from '../../cores'
import { GraficoAnual } from './GraficoAnual'

interface Props {
  ano: string
  /** Do ano inteiro. */
  lancamentos: Lancamento[]
  mesEscolhido: string | null
  aoEscolherMes: (mes: string) => void
  /** O detalhe do ano ou do mês escolhido. Recebe os destaques do ano. */
  children: (destaques: ReactNode) => ReactNode
}

const nomeDoMes = ({ mes }: ResumoMes) => formatarData(dataDaChave(`${mes}-01`), { month: 'long' })

const maiorMes = (meses: ResumoMes[], campo: 'ganhos' | 'gastos') =>
  meses.reduce((maior, mes) => (mes[campo] > maior[campo] ? mes : maior))

function Destaque({ nome, detalhe, valor }: { nome: string; detalhe: string; valor: number }) {
  const reais = useReais()
  return (
    <Box
      sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1.25, borderTop: 1, borderColor: 'divider' }}
    >
      <Box>
        <Typography>{nome}</Typography>
        <Typography variant="body2" color="textSecondary">
          {detalhe}
        </Typography>
      </Box>
      <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{reais(valor)}</Typography>
    </Box>
  )
}

export default function AnualTela({ ano, lancamentos, mesEscolhido, aoEscolherMes, children }: Props) {
  const reais = useReais()
  // Na primeira vez, esta tela chega depois da página e digita os próprios textos.
  const tela = useDigitacao<HTMLDivElement>()
  const resumo = resumir(lancamentos)
  const meses = resumoPorMes(lancamentos, ano)
  const maisGastos = maiorMes(meses, 'gastos')
  const maisGanhos = maiorMes(meses, 'ganhos')
  const totais = [
    { nome: 'Ganhos', valor: resumo.ganhos, cor: CORES.ganhos },
    { nome: 'Gastos', valor: resumo.gastos, cor: CORES.gastos },
    { nome: 'Investido', valor: resumo.investido, cor: CORES.investido },
  ]

  if (lancamentos.length === 0) {
    return (
      <Cartao>
        <Typography color="textSecondary" sx={{ py: 5, textAlign: 'center' }}>
          Nenhum lançamento em {ano}.
        </Typography>
      </Cartao>
    )
  }

  return (
    <Box ref={tela} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
      <Cartao id="grafico-anual" sx={{ scrollMarginTop: 16 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 1.5, mb: 2 }}>
          <Typography variant="h2" sx={{ mr: 'auto' }}>
            Ganhos, gastos e investimentos
          </Typography>
          {totais.map(({ nome, valor, cor }) => (
            <Box key={nome}>
              <Typography variant="body2" color="textSecondary">
                <Box
                  component="span"
                  sx={{ display: 'inline-block', width: 10, height: 10, mr: 0.75, borderRadius: '3px', bgcolor: cor }}
                />
                {nome}
              </Typography>
              <Typography sx={{ fontSize: '1.2rem', fontWeight: 700 }}>{reais(valor)}</Typography>
            </Box>
          ))}
        </Box>
        <GraficoAnual meses={meses} escolhido={mesEscolhido} aoEscolher={aoEscolherMes} />
      </Cartao>
      {children(
        <Cartao>
          <Typography variant="h2" sx={{ mb: 1 }}>
            Destaques do ano
          </Typography>
          {maisGastos.gastos > 0 && (
            <Destaque nome="Mês com mais gastos" detalhe={nomeDoMes(maisGastos)} valor={maisGastos.gastos} />
          )}
          {maisGanhos.ganhos > 0 && (
            <Destaque nome="Mês com mais ganhos" detalhe={nomeDoMes(maisGanhos)} valor={maisGanhos.ganhos} />
          )}
          <Destaque
            nome={resumo.sobra < 0 ? 'Saiu do caixa' : 'Sobrou no caixa'}
            detalhe="Quanto o caixa mudou, com as faturas pagas"
            valor={Math.abs(resumo.sobra)}
          />
        </Cartao>,
      )}
    </Box>
  )
}
