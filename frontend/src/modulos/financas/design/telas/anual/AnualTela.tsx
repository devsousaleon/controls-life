import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave, formatarData } from '../../../../../compartilhado/funcionalidades/tempo'
import { categoriaQueMaisCresceu, destaquesDaSobra, type ComparacaoAnos } from '../../../dominio/analise'
import { formatarReais } from '../../../dominio/dinheiro'
import { gastosPorCategoria, resumir, resumoPorMes, type ResumoMes } from '../../../dominio/resumo'
import { corDaCategoria } from '../../../dominio/organizacao'
import type { Lancamento, Livro } from '../../../dominio/tipos'
import { CartaoCategorias } from '../../componentes/CartaoCategorias'
import { CORES } from '../../cores'
import { AnoContraAno } from './AnoContraAno'
import { GraficoAnual } from './GraficoAnual'
import { GraficoSaldos } from './GraficoSaldos'
import { MapaGastos } from './MapaGastos'

interface Props {
  ano: string
  mesAtual: string
  livro: Livro
  lancamentos: Lancamento[]
  comparacao: ComparacaoAnos
  aoAbrirMes: (mes: string) => void
}

const nomeDoMes = ({ mes }: ResumoMes) => formatarData(dataDaChave(`${mes}-01`), { month: 'long' })

const maiorMes = (meses: ResumoMes[], campo: 'ganhos' | 'gastos') =>
  meses.reduce((maior, mes) => (mes[campo] > maior[campo] ? mes : maior))

function Destaque({ nome, detalhe, valor, sinal = false }: { nome: string; detalhe: string; valor: number; sinal?: boolean }) {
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
      <Typography
        sx={{
          fontWeight: 600,
          whiteSpace: 'nowrap',
          color: sinal ? (valor < 0 ? 'error.main' : 'success.main') : 'text.primary',
        }}
      >
        {sinal && valor !== 0 ? (valor > 0 ? '+' : '−') : ''}
        {formatarReais(sinal ? Math.abs(valor) : valor)}
      </Typography>
    </Box>
  )
}

export default function AnualTela({ ano, mesAtual, livro, lancamentos, comparacao, aoAbrirMes }: Props) {
  const resumo = resumir(lancamentos)
  const meses = resumoPorMes(lancamentos, ano)
  const maisGastos = maiorMes(meses, 'gastos')
  const maisGanhos = maiorMes(meses, 'ganhos')
  // Destaques de lucro (ganhos menos gastos), por mês com registro.
  const lucros = meses.map((m) => ({ ...m, sobra: m.ganhos - m.gastos }))
  const sobra = destaquesDaSobra(lucros)
  const cresceu = comparacao.temAnterior ? categoriaQueMaisCresceu(comparacao.categorias) : null
  const lucroTotal = resumo.ganhos - resumo.gastos
  const totais = [
    { nome: 'Ganhos', valor: resumo.ganhos, cor: CORES.ganhos },
    { nome: 'Gastos', valor: resumo.gastos, cor: CORES.gastos },
    { nome: 'Investido', valor: resumo.investido, cor: CORES.investido },
    { nome: lucroTotal < 0 ? 'Prejuízo' : 'Lucro', valor: Math.abs(lucroTotal), cor: CORES.lucro, linha: true },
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
          <Box sx={{ mr: 'auto' }}>
            <Typography variant="h2">Ganhos, gastos e lucro</Typography>
            <Typography variant="body2" color="textSecondary">
              A linha é o lucro de cada mês (ganhos menos gastos). Clique num mês para abri-lo.
            </Typography>
          </Box>
          {totais.map(({ nome, valor, cor, linha }) => (
            <Box key={nome}>
              <Typography variant="body2" color="textSecondary">
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    verticalAlign: 'middle',
                    width: 10,
                    height: linha ? 3 : 10,
                    mr: 0.75,
                    borderRadius: '3px',
                    bgcolor: cor,
                  }}
                />
                {nome}
              </Typography>
              <Typography sx={{ fontSize: '1.2rem', fontWeight: 700 }}>{formatarReais(valor)}</Typography>
            </Box>
          ))}
        </Box>
        <GraficoAnual meses={meses} aoAbrirMes={aoAbrirMes} />
      </Cartao>
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          alignItems: 'start',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.4fr) minmax(0, 1fr)' },
        }}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
          <GraficoSaldos livro={livro} ano={ano} mesAtual={mesAtual} />
          <CartaoCategorias
            categorias={gastosPorCategoria(lancamentos).map((c) => ({ ...c, cor: corDaCategoria(livro, 'gasto', c.nome) }))}
          />
        </Box>
        <Cartao>
          <Typography variant="h2" sx={{ mb: 1 }}>
            Destaques do ano
          </Typography>
          {sobra && (
            <>
              <Destaque nome="Melhor mês" detalhe={`${nomeDoMes(sobra.melhor)}, maior lucro`} valor={sobra.melhor.sobra} sinal />
              <Destaque nome="Pior mês" detalhe={`${nomeDoMes(sobra.pior)}, menor lucro`} valor={sobra.pior.sobra} sinal />
              <Destaque nome="Lucro médio" detalhe="Por mês com registros" valor={sobra.media} sinal />
            </>
          )}
          {maisGastos.gastos > 0 && (
            <Destaque nome="Mês com mais gastos" detalhe={nomeDoMes(maisGastos)} valor={maisGastos.gastos} />
          )}
          {maisGanhos.ganhos > 0 && (
            <Destaque nome="Mês com mais ganhos" detalhe={nomeDoMes(maisGanhos)} valor={maisGanhos.ganhos} />
          )}
          {cresceu && (
            <Destaque
              nome="Categoria que mais cresceu"
              detalhe={`${cresceu.nome}, em relação a ${comparacao.anoAnterior}`}
              valor={cresceu.atual - cresceu.anterior}
            />
          )}
          <Destaque
            nome={resumo.sobra < 0 ? 'Saiu do caixa' : 'Sobrou no caixa'}
            detalhe="Ganhos menos gastos e investimentos"
            valor={Math.abs(resumo.sobra)}
          />
        </Cartao>
      </Box>
      <AnoContraAno ano={ano} comparacao={comparacao} />
      <MapaGastos ano={ano} lancamentos={lancamentos} corDe={(nome) => corDaCategoria(livro, 'gasto', nome)} aoAbrirMes={aoAbrirMes} />
    </Box>
  )
}
