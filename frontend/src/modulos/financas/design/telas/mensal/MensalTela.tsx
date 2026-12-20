import { lazy, Suspense, useState } from 'react'
import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { categoriasComMedia, chaveDoEstabelecimento, type Estabelecimento } from '../../../dominio/analise'
import { formatarReais } from '../../../dominio/dinheiro'
import { resumir } from '../../../dominio/resumo'
import { corDaCategoria } from '../../../dominio/organizacao'
import type { Lancamento, Livro, Meta } from '../../../dominio/tipos'
import { BarrasHorizontais } from '../../componentes/BarrasHorizontais'
import { CartaoCategorias } from '../../componentes/CartaoCategorias'
import { CORES } from '../../cores'
import { FixosEVariaveis, MaioresGastos, OndeMaisGastei } from './CartoesDoMes'
import { LimitesDoMes, Metas, Parcelas, PrevisaoDoMes } from './CartoesPlanejamento'
import { LancamentosFixos } from './LancamentosFixos'
import { escolhidoEm, filtroDaCategoria, filtroDoLugar, filtroDoResumo, type FiltroLista } from './filtro'
import { ListaLancamentos } from './ListaLancamentos'

// Carregado à parte, porque traz a biblioteca de gráficos.
const GraficoRitmo = lazy(() => import('./GraficoRitmo'))

interface Props {
  mes: string
  hoje: string
  livro: Livro
  /** Lançamentos do mês. */
  lancamentos: Lancamento[]
  aoEditar: (lancamento: Lancamento) => void
  aoEditarLimites: () => void
  aoCriarMeta: () => void
  aoEditarMeta: (meta: Meta) => void
}

export function MensalTela(props: Props) {
  // Ao trocar de mês, o filtro da lista volta a mostrar tudo.
  return <Conteudo key={props.mes} {...props} />
}

function Conteudo({ mes, hoje, livro, lancamentos, aoEditar, aoEditarLimites, aoCriarMeta, aoEditarMeta }: Props) {
  const todos = livro.lancamentos
  const resumo = resumir(lancamentos)
  const [filtro, setFiltro] = useState<FiltroLista | null>(null)

  /** Clicar de novo no mesmo item tira o filtro. */
  function alternar(novo: FiltroLista) {
    setFiltro(filtro?.origem === novo.origem && filtro.nome === novo.nome ? null : novo)
  }

  /** Um lugar com uma compra só abre o lançamento; com várias, mostra todas na lista. */
  function escolherLugar(lugar: Estabelecimento) {
    if (lugar.vezes === 1) {
      const unico = lancamentos.find((l) => l.tipo === 'gasto' && chaveDoEstabelecimento(l.nome) === lugar.chave)
      if (unico) return aoEditar(unico)
    }
    alternar(filtroDoLugar(lugar.chave, lugar.nome))
  }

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
          <Typography variant="h2" sx={{ mb: 0.5 }}>
            Resumo do mês
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            Clique para ver os lançamentos.
          </Typography>
          <BarrasHorizontais
            selecionada={escolhidoEm(filtro, 'resumo')}
            aoEscolher={(nome) => alternar(filtroDoResumo(nome))}
            barras={[
              { nome: 'Ganhos', valor: resumo.ganhos, cor: CORES.ganhos },
              { nome: 'Gastos', valor: resumo.gastos, cor: CORES.gastos },
              { nome: 'Investido', valor: resumo.investido, cor: CORES.investido },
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
            <Typography sx={{ fontWeight: 600 }}>{formatarReais(Math.abs(resumo.sobra))}</Typography>
          </Box>
          <FixosEVariaveis todos={todos} mes={mes} />
        </Cartao>
        <LimitesDoMes
          livro={livro}
          mes={mes}
          hoje={hoje}
          lancamentos={lancamentos}
          selecionada={escolhidoEm(filtro, 'categoria')}
          aoEscolher={(categoria) => alternar(filtroDaCategoria(categoria))}
          aoEditar={aoEditarLimites}
        />
        <Metas livro={livro} hoje={hoje} aoCriar={aoCriarMeta} aoEditar={aoEditarMeta} />
        <CartaoCategorias
          categorias={categoriasComMedia(todos, mes).map((c) => ({ ...c, cor: corDaCategoria(livro, 'gasto', c.nome) }))}
          selecionada={escolhidoEm(filtro, 'categoria')}
          aoEscolher={(categoria) => setFiltro(categoria === null ? null : filtroDaCategoria(categoria))}
        />
        <Parcelas todos={todos} mes={mes} />
        <MaioresGastos lancamentos={lancamentos} aoEditar={aoEditar} />
        <OndeMaisGastei
          lancamentos={lancamentos}
          selecionado={escolhidoEm(filtro, 'lugar')}
          aoEscolher={escolherLugar}
        />
        {livro.fixos.length > 0 && <LancamentosFixos fixos={livro.fixos} />}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        {hoje.startsWith(`${mes}-`) && <PrevisaoDoMes livro={livro} hoje={hoje} />}
        <Suspense fallback={null}>
          <GraficoRitmo mes={mes} hoje={hoje} todos={todos} />
        </Suspense>
        <ListaLancamentos
          lancamentos={lancamentos}
          periodo={mes}
          aoEditar={aoEditar}
          filtro={filtro}
          aoLimparFiltro={() => setFiltro(null)}
        />
      </Box>
    </Box>
  )
}
