import { lazy, Suspense, useState } from 'react'
import { Alert, Box, Button, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import { GradeMeses } from '../../../compartilhado/design/GradeMeses'
import { Indicador } from '../../../compartilhado/design/Indicador'
import { PaginaModulo } from '../../../compartilhado/design/PaginaModulo'
import { SeletorPeriodo } from '../../../compartilhado/design/SeletorPeriodo'
import { useEstadoDaTela } from '../../../compartilhado/funcionalidades/estadoDaTela'
import { dataDaChave, formatarData, somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { useAtalhos } from '../../../compartilhado/funcionalidades/useAtalhos'
import { dataNoMes } from '../dominio/livro'
import {
  diasNoIntervalo,
  intervaloAnterior,
  intervaloDoAno,
  intervaloDoMes,
  lancamentosEntre,
  moverIntervalo,
  ultimosDias,
  type Intervalo,
  type Visao,
} from '../dominio/periodo'
import { proximasDoMes } from '../dominio/previsao'
import { resumir, resumoPorMes, saldosAtuais } from '../dominio/resumo'
import type { Lancamento } from '../dominio/tipos'
import { nomeDoAnterior, textoDaComparacao, textoDoIntervalo } from '../funcionalidades/textos'
import { useFinancas, useLancarFixos } from '../funcionalidades/useFinancas'
import { useFiltros } from '../funcionalidades/useFiltros'
import { useReais } from '../funcionalidades/useReais'
import { CartaoCategorias } from './componentes/CartaoCategorias'
import { ImportarDialog } from './componentes/ImportarDialog'
import { LancamentoDialog } from './componentes/LancamentoDialog'
import { ID_DA_LISTA, ListaLancamentos } from './componentes/lista/ListaLancamentos'
import { PeriodoLivre } from './componentes/PeriodoLivre'
import { SaldosDialog } from './componentes/SaldosDialog'
import { MensalTela } from './telas/mensal/MensalTela'

// Carregada só ao abrir, porque traz a biblioteca de gráficos.
const AnualTela = lazy(() => import('./telas/anual/AnualTela'))

type Janela =
  | { tipo: 'saldos' }
  | { tipo: 'importar' }
  | { tipo: 'lancamento'; lancamento?: Lancamento; modelo?: Lancamento }

const VISOES: { id: Visao; nome: string }[] = [
  { id: 'mensal', nome: 'Mensal' },
  { id: 'anual', nome: 'Anual' },
  { id: 'livre', nome: 'Período' },
]

const TEXTOS: Record<Visao, { descricao: string; gasto: string; resumo: string }> = {
  mensal: { descricao: 'Seu dinheiro neste mês', gasto: 'Gasto no mês', resumo: 'Resumo do mês' },
  anual: { descricao: 'Seu dinheiro neste ano', gasto: 'Gasto no ano', resumo: 'Resumo do ano' },
  livre: { descricao: 'Seu dinheiro neste período', gasto: 'Gasto no período', resumo: 'Resumo do período' },
}

export function FinancasTela() {
  const { dia: hoje } = useAgora()
  const livro = useFinancas()
  const reais = useReais()
  const { filtros, mudar: mudarFiltros } = useFiltros()
  useLancarFixos(hoje)
  const [visao, setVisao] = useEstadoDaTela<Visao>('financas:visao', 'mensal')
  // Enquanto a pessoa não navega, acompanha o mês atual.
  const [escolhido, setEscolhido] = useEstadoDaTela<string | null>('financas:mes', null)
  const [livre, setLivre] = useEstadoDaTela<Intervalo | null>('financas:livre', null)
  const [janela, setJanela] = useState<Janela | null>(null)

  const mesAtual = hoje.slice(0, 7)
  const mes = escolhido ?? mesAtual
  const ano = mes.slice(0, 4)
  const intervalo =
    visao === 'mensal' ? intervaloDoMes(mes) : visao === 'anual' ? intervaloDoAno(ano) : (livre ?? ultimosDias(30, hoje))
  const noPeriodoAtual = intervalo.fim >= hoje
  const anterior = intervaloAnterior(visao, intervalo, hoje)
  const nomeAnterior = nomeDoAnterior(visao, anterior, noPeriodoAtual && hoje < intervalo.fim)

  const lancamentos = lancamentosEntre(livro.lancamentos, intervalo)
  const anteriores = lancamentosEntre(livro.lancamentos, anterior)
  const { ganhos, gastos } = resumir(lancamentos)
  const saldos = saldosAtuais(livro)
  const semDados =
    livro.lancamentos.length === 0 && livro.inicial.caixa === 0 && livro.inicial.investido === 0
  const comRegistro = new Set(livro.lancamentos.map((l) => l.data.slice(0, 7)))

  const irPara = (novo: string) => setEscolhido(novo >= mesAtual ? null : novo)
  const abrirMes = (novo: string) => {
    if (novo > mesAtual) return
    irPara(novo)
    setVisao('mensal')
  }

  function mover(sentido: 1 | -1) {
    if (visao === 'livre') setLivre(moverIntervalo(intervalo, sentido, hoje))
    else irPara(somarMeses(mes, visao === 'mensal' ? sentido : 12 * sentido))
  }

  function voltarParaHoje() {
    if (visao === 'livre') setLivre(ultimosDias(diasNoIntervalo(intervalo), hoje))
    else setEscolhido(null)
  }

  /** Vendo um período passado, sugere uma data dele em vez de hoje. */
  function dataSugerida(): string {
    if (noPeriodoAtual) return hoje
    return visao === 'mensal' ? dataNoMes(mes, Number(hoje.slice(8))) : intervalo.fim
  }

  function filtrarCategoria(categoria: string) {
    const jaFiltrada = filtros.categorias.includes(categoria)
    mudarFiltros(
      jaFiltrada
        ? { categorias: filtros.categorias.filter((c) => c !== categoria) }
        : { tipo: 'gasto', categorias: [categoria] },
    )
    // No ano, a lista fica no fim da página.
    if (visao === 'anual' && !jaFiltrada) {
      document.getElementById(ID_DA_LISTA)?.scrollIntoView({ block: 'start' })
    }
  }

  function detalheDosGastos(): string | null {
    if (visao === 'anual') {
      const meses = resumoPorMes(lancamentos, ano).filter((m) => m.temRegistro).length
      return meses > 0 ? `Média de ${reais(Math.round(gastos / meses))} por mês com registros` : null
    }
    return ganhos > 0 ? `${Math.round((gastos / ganhos) * 100)}% do que você ganhou` : null
  }

  const novoLancamento = () => setJanela({ tipo: 'lancamento' })
  useAtalhos({ n: novoLancamento })

  const titulo =
    visao === 'mensal'
      ? formatarData(dataDaChave(`${mes}-01`), { month: 'long', year: 'numeric' })
      : visao === 'anual'
        ? ano
        : textoDoIntervalo(intervalo)

  const categorias = (
    <CartaoCategorias
      lancamentos={lancamentos}
      anteriores={anteriores}
      nomeAnterior={nomeAnterior}
      limites={visao === 'mensal' ? livro.limites : undefined}
      escolhidas={filtros.categorias}
      aoEscolher={filtrarCategoria}
    />
  )
  const lista = (
    <ListaLancamentos
      lancamentos={lancamentos}
      periodo={visao === 'mensal' ? mes : visao === 'anual' ? ano : `${intervalo.inicio}-a-${intervalo.fim}`}
      aoEditar={(lancamento) => setJanela({ tipo: 'lancamento', lancamento })}
    />
  )
  const detalhe = detalheDosGastos()

  return (
    <PaginaModulo
      titulo={
        <SeletorPeriodo
          titulo={titulo}
          aoAnterior={() => mover(-1)}
          aoProximo={noPeriodoAtual ? undefined : () => mover(1)}
          aoHoje={noPeriodoAtual ? undefined : voltarParaHoje}
        >
          {(fechar) =>
            visao === 'livre' ? (
              <PeriodoLivre intervalo={intervalo} hoje={hoje} aoMudar={setLivre} />
            ) : visao === 'mensal' ? (
              <GradeMeses
                mes={mes}
                maximo={mesAtual}
                comRegistro={comRegistro}
                aoEscolher={(novo) => {
                  irPara(novo)
                  fechar()
                }}
              />
            ) : (
              <Box sx={{ display: 'grid', maxHeight: 320, overflowY: 'auto' }}>
                {[...new Set([mesAtual, mes, ...comRegistro].map((m) => m.slice(0, 4)))]
                  .sort()
                  .reverse()
                  .map((opcao) => (
                    <Button
                      key={opcao}
                      variant={opcao === ano ? 'contained' : 'text'}
                      aria-pressed={opcao === ano}
                      onClick={() => {
                        irPara(`${opcao}${mes.slice(4)}`)
                        fechar()
                      }}
                    >
                      {opcao}
                    </Button>
                  ))}
              </Box>
            )
          }
        </SeletorPeriodo>
      }
      descricao={TEXTOS[visao].descricao}
      acoes={
        <>
          <ToggleButtonGroup
            exclusive
            size="small"
            color="primary"
            value={visao}
            aria-label="Período das finanças"
            onChange={(_, nova: Visao | null) => nova && setVisao(nova)}
          >
            {VISOES.map(({ id, nome }) => (
              <ToggleButton key={id} value={id} sx={{ px: 2 }}>
                {nome}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <Button variant="outlined" onClick={() => setJanela({ tipo: 'importar' })}>
            Importar do banco
          </Button>
          <Tooltip describeChild title="Atalho: N">
            <Button variant="contained" onClick={novoLancamento}>
              Novo lançamento
            </Button>
          </Tooltip>
        </>
      }
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        {semDados && (
          <Alert
            severity="info"
            action={
              <Button color="inherit" size="small" onClick={() => setJanela({ tipo: 'saldos' })}>
                Informar
              </Button>
            }
          >
            Comece informando quanto você tem hoje em caixa e investido.
          </Alert>
        )}
        <Box
          sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '1.35fr 1fr 1fr' } }}
        >
          <Indicador
            destaque
            nome="Em caixa hoje"
            valor={reais(saldos.caixa)}
            detalhe="Disponível para Pix agora"
            acao={
              !semDados && (
                <Button size="small" sx={{ mt: 1, ml: -0.75 }} onClick={() => setJanela({ tipo: 'saldos' })}>
                  Ajustar saldos
                </Button>
              )
            }
          />
          <Indicador
            nome="Total investido hoje"
            valor={reais(saldos.investido)}
            detalhe="Caixinhas e outros investimentos"
          />
          <Indicador
            nome={TEXTOS[visao].gasto}
            valor={reais(gastos)}
            detalhe={textoDaComparacao(gastos, resumir(anteriores).gastos, nomeAnterior)}
            acao={
              detalhe && (
                <Typography variant="body2" color="textSecondary">
                  {detalhe}
                </Typography>
              )
            }
          />
        </Box>
        {visao === 'anual' ? (
          <Suspense fallback={null}>
            <AnualTela
              livro={livro}
              ano={ano}
              hoje={hoje}
              lancamentos={lancamentos}
              categorias={categorias}
              lista={lista}
              aoAbrirMes={abrirMes}
            />
          </Suspense>
        ) : (
          <MensalTela
            livro={livro}
            hoje={hoje}
            titulo={TEXTOS[visao].resumo}
            lancamentos={lancamentos}
            previstas={visao === 'mensal' && mes === mesAtual ? proximasDoMes(livro, hoje) : []}
            categorias={categorias}
            lista={lista}
          />
        )}
      </Box>
      {janela?.tipo === 'saldos' && (
        <SaldosDialog atuais={saldos} aoFechar={() => setJanela(null)} />
      )}
      {janela?.tipo === 'importar' && (
        <ImportarDialog
          hoje={hoje}
          aoFechar={() => setJanela(null)}
          aoImportar={(mesImportado) => {
            setVisao('mensal')
            irPara(mesImportado || mesAtual)
          }}
        />
      )}
      {janela?.tipo === 'lancamento' && (
        <LancamentoDialog
          // Ao duplicar, abre um formulário novo no lugar do que estava aberto.
          key={janela.modelo ? `copia-${janela.modelo.id}` : 'lancamento'}
          hoje={hoje}
          dataInicial={dataSugerida()}
          lancamento={janela.lancamento}
          modelo={janela.modelo}
          aoDuplicar={(modelo) => setJanela({ tipo: 'lancamento', modelo })}
          aoFechar={() => setJanela(null)}
        />
      )}
    </PaginaModulo>
  )
}
