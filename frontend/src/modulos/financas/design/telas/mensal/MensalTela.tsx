import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { filtrarCategoria, filtrarTipo, resumir, type Filtro, type FiltroTipo } from '../../../dominio/resumo'
import type { Lancamento, LancamentoFixo } from '../../../dominio/tipos'
import { useReais } from '../../../funcionalidades/useReais'
import { BarrasHorizontais } from '../../componentes/BarrasHorizontais'
import { CartaoCategorias } from '../../componentes/CartaoCategorias'
import { CORES } from '../../cores'
import { LancamentosFixos } from './LancamentosFixos'
import { ListaLancamentos } from './ListaLancamentos'

interface Props {
  /** "no mês", "no dia", "no ano" ou "no período". */
  nomeDoPeriodo: string
  /** Parte do nome do arquivo exportado. */
  arquivo: string
  lancamentos: Lancamento[]
  fixos: LancamentoFixo[]
  filtro: Filtro
  aoFiltrar: (filtro: Filtro) => void
  aoEditar: (lancamento: Lancamento) => void
  /** Cartão a mais na coluna do resumo. */
  extra?: ReactNode
}

/** Resumo, categorias e lançamentos de um período qualquer. */
export function MensalTela({
  nomeDoPeriodo,
  arquivo,
  lancamentos,
  fixos,
  filtro,
  aoFiltrar,
  aoEditar,
  extra,
}: Props) {
  const reais = useReais()
  const resumo = resumir(lancamentos)
  const temCartao = lancamentos.some((l) => l.tipo === 'fatura' || l.pagamento === 'cartao')
  /** Clicar de novo na mesma barra tira o filtro. */
  const barra = (tipo: FiltroTipo) => ({
    ativa: filtro.tipo === tipo,
    aoClicar: () => aoFiltrar(filtrarTipo(filtro, filtro.tipo === tipo ? 'todos' : tipo)),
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
          {temCartao && (
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
              Compras no cartão só saem do caixa quando a fatura é paga.
            </Typography>
          )}
        </Cartao>
        <CartaoCategorias
          lancamentos={lancamentos}
          escolhida={filtro.categoria}
          aoEscolher={(categoria) => aoFiltrar(filtrarCategoria(filtro, categoria))}
        />
        {extra}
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
