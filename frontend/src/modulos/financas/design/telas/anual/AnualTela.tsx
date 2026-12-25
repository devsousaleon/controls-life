import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave, formatarData } from '../../../../../compartilhado/funcionalidades/tempo'
import { patrimonioPorMes } from '../../../dominio/previsao'
import { resumir, resumoPorMes, type ResumoMes } from '../../../dominio/resumo'
import type { Lancamento, Livro } from '../../../dominio/tipos'
import { useReais } from '../../../funcionalidades/useReais'
import { CORES } from '../../cores'
import { GraficoAnual } from './GraficoAnual'
import { GraficoPatrimonio } from './GraficoPatrimonio'

interface Props {
  livro: Livro
  ano: string
  hoje: string
  lancamentos: Lancamento[]
  categorias: ReactNode
  lista: ReactNode
  aoAbrirMes: (mes: string) => void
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

export default function AnualTela({ livro, ano, hoje, lancamentos, categorias, lista, aoAbrirMes }: Props) {
  const reais = useReais()
  const patrimonio = patrimonioPorMes(livro, ano, hoje)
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
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
      <Cartao>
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
        <GraficoAnual meses={meses} aoAbrirMes={aoAbrirMes} />
        <Typography variant="body2" color="textSecondary">
          Clique em um mês para abrir os detalhes dele.
        </Typography>
      </Cartao>
      <Cartao>
        <Typography variant="h2">Evolução do patrimônio</Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          Caixa mais investido no fim de cada mês. Ao ajustar os saldos, os meses anteriores mudam junto.
        </Typography>
        <GraficoPatrimonio meses={patrimonio} />
      </Cartao>
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          alignItems: 'start',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.4fr) minmax(0, 1fr)' },
        }}
      >
        {categorias}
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
            detalhe="Ganhos menos gastos e investimentos"
            valor={Math.abs(resumo.sobra)}
          />
        </Cartao>
      </Box>
      {lista}
    </Box>
  )
}
