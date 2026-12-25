import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { resumir, type FiltroTipo } from '../../../dominio/resumo'
import type { Lancamento, LancamentoFixo } from '../../../dominio/tipos'
import { useReais } from '../../../funcionalidades/useReais'
import { BarrasHorizontais } from '../../componentes/BarrasHorizontais'
import { CartaoCategorias } from '../../componentes/CartaoCategorias'
import { CORES } from '../../cores'
import { LancamentosFixos } from './LancamentosFixos'
import { ListaLancamentos } from './ListaLancamentos'

interface Props {
  /** "no mês", "no dia" ou "no período". */
  nomeDoPeriodo: string
  /** Parte do nome do arquivo exportado. */
  arquivo: string
  lancamentos: Lancamento[]
  fixos: LancamentoFixo[]
  filtro: FiltroTipo
  aoFiltrar: (filtro: FiltroTipo) => void
  aoEditar: (lancamento: Lancamento) => void
}

export function MensalTela({
  nomeDoPeriodo,
  arquivo,
  lancamentos,
  fixos,
  filtro,
  aoFiltrar,
  aoEditar,
}: Props) {
  const reais = useReais()
  const resumo = resumir(lancamentos)
  /** Clicar de novo na mesma barra tira o filtro. */
  const barra = (tipo: FiltroTipo) => ({
    ativa: filtro === tipo,
    aoClicar: () => aoFiltrar(filtro === tipo ? 'todos' : tipo),
  })

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2.5,
        alignItems: 'start',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1.2fr)' },
      }}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        <Cartao>
          <Typography variant="h2">Resumo {nomeDoPeriodo.replace('no ', 'do ')}</Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>
            Clique em uma linha para filtrar os lançamentos
          </Typography>
          <BarrasHorizontais
            barras={[
              { nome: 'Ganhos', valor: resumo.ganhos, cor: CORES.ganhos, ...barra('ganho') },
              { nome: 'Gastos', valor: resumo.gastos, cor: CORES.gastos, ...barra('gasto') },
              { nome: 'Investido', valor: resumo.investido, cor: CORES.investido, ...barra('investido') },
            ]}
          />
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              mt: 2,
              pt: 2,
              borderTop: 1,
              borderColor: 'divider',
            }}
          >
            <Typography color="textSecondary">
              {resumo.sobra < 0 ? 'Saiu do caixa' : 'Sobrou no caixa'}
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>{reais(Math.abs(resumo.sobra))}</Typography>
          </Box>
        </Cartao>
        <CartaoCategorias lancamentos={lancamentos} />
        {fixos.length > 0 && <LancamentosFixos fixos={fixos} />}
      </Box>
      <ListaLancamentos
        lancamentos={lancamentos}
        nomeDoPeriodo={nomeDoPeriodo}
        arquivo={arquivo}
        filtro={filtro}
        aoFiltrar={aoFiltrar}
        aoEditar={aoEditar}
      />
    </Box>
  )
}
