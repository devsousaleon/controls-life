import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Alert, Box, Button } from '@mui/material'
import { movimentoReduzido } from '../../../compartilhado/design/movimento'
import { Indicador } from '../../../compartilhado/design/Indicador'
import { PaginaModulo } from '../../../compartilhado/design/PaginaModulo'
import { dataDaChave, formatarData, somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import {
  diasNoIntervalo,
  intervaloDoMes,
  lancamentosEntre,
  moverIntervalo,
  ultimosDias,
  type Intervalo,
  type Visao,
} from '../dominio/periodo'
import { parcelasFuturas } from '../dominio/cartao'
import {
  ateODia,
  lancamentosDe,
  resumir,
  resumoPorMes,
  saldosAtuais,
  SEM_FILTRO,
  type Filtro,
} from '../dominio/resumo'
import type { Lancamento } from '../dominio/tipos'
import { useFinancas, useLancarFixos } from '../funcionalidades/useFinancas'
import { useReais } from '../funcionalidades/useReais'
import { CategoriasDialog } from './componentes/CategoriasDialog'
import { DatasDoCartaoDialog } from './componentes/DatasDoCartaoDialog'
import { DatasDoPeriodo } from './componentes/DatasDoPeriodo'
import { FaixaDeDias } from './componentes/FaixaDeDias'
import { FaixaDeMeses } from './componentes/FaixaDeMeses'
import { GrupoAcoes } from './componentes/GrupoAcoes'
import { GrupoPeriodo } from './componentes/GrupoPeriodo'
import { ImportarDialog } from './componentes/ImportarDialog'
import { IndicadorFatura } from './componentes/IndicadorFatura'
import { LancamentoDialog } from './componentes/LancamentoDialog'
import { SaldosDialog } from './componentes/SaldosDialog'
import { MesDoAno } from './telas/anual/MesDoAno'
import { LimitesDoMes } from './telas/mensal/LimitesDoMes'
import { MensalTela } from './telas/mensal/MensalTela'
import { ParcelasFuturas } from './telas/mensal/ParcelasFuturas'
import { PrevisaoDoMes } from './telas/mensal/PrevisaoDoMes'

// Carregada só ao abrir, porque traz a biblioteca de gráficos.
const AnualTela = lazy(() => import('./telas/anual/AnualTela'))

type Janela =
  | { tipo: 'saldos' }
  | { tipo: 'importar' }
  | { tipo: 'categorias' }
  | { tipo: 'cartao' }
  | { tipo: 'lancamento'; lancamento?: Lancamento; faturaAPagar?: number }

const diaCurto = (dia: string) =>
  dataDaChave(dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })

export function FinancasTela() {
  const { dia: hoje } = useAgora()
  const livro = useFinancas()
  const reais = useReais()
  useLancarFixos(hoje)
  const [visao, setVisao] = useState<Visao>('mensal')
  // Enquanto a pessoa não navega, acompanha o mês atual.
  const [escolhido, setEscolhido] = useState<string | null>(null)
  /** Dia escolhido na faixa. null mostra o mês inteiro. */
  const [diaEscolhido, setDiaEscolhido] = useState<string | null>(null)
  const [livre, setLivre] = useState<Intervalo | null>(null)
  /** Mês escolhido na visão anual. null mostra o ano inteiro. */
  const [mesDoAno, setMesDoAno] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<Filtro>(SEM_FILTRO)
  const [janela, setJanela] = useState<Janela | null>(null)

  const mesAtual = hoje.slice(0, 7)
  const mes = escolhido ?? mesAtual
  const ano = mes.slice(0, 4)
  const dia = visao === 'mensal' ? diaEscolhido : null
  const intervalo: Intervalo =
    visao === 'periodo'
      ? (livre ?? ultimosDias(30, hoje))
      : visao === 'anual'
        ? { inicio: `${ano}-01-01`, fim: `${ano}-12-31` }
        : dia
          ? { inicio: dia, fim: dia }
          : intervaloDoMes(mes)

  const mesFiltrado = visao === 'anual' ? mesDoAno : null
  // As parcelas dos próximos meses ficam no quadro próprio, sem entrar nas somas do ano.
  const ateEsteMes = ateODia(livro.lancamentos, intervaloDoMes(mesAtual).fim)
  const doIntervalo = lancamentosEntre(ateEsteMes, intervalo)
  const lancamentos = mesFiltrado ? lancamentosDe(doIntervalo, mesFiltrado) : doIntervalo
  const { ganhos, gastos } = resumir(lancamentos)
  const saldos = saldosAtuais(livro)
  // Com um dia escolhido, as caixas mostram como estava no fim dele.
  const saldosMostrados = dia ? saldosAtuais({ ...livro, lancamentos: ateODia(livro.lancamentos, dia) }) : saldos
  const parcelas = parcelasFuturas(livro, hoje)
  const temLimites = Object.keys(livro.limites).length > 0
  const semDados =
    livro.lancamentos.length === 0 && livro.inicial.caixa === 0 && livro.inicial.investido === 0
  const quando = dia && dia !== hoje ? `em ${diaCurto(dia)}` : 'hoje'
  const nomeDoPeriodo = {
    mensal: dia ? 'no dia' : 'no mês',
    anual: mesFiltrado ? 'no mês' : 'no ano',
    periodo: 'no período',
  }[visao]

  // Leva até o gráfico, para o detalhe do mês aparecer logo abaixo dele.
  useEffect(() => {
    if (!mesFiltrado) return
    document
      .getElementById('grafico-anual')
      ?.scrollIntoView({ behavior: movimentoReduzido() ? 'auto' : 'smooth', block: 'start' })
  }, [mesFiltrado])

  function abrirMes(novo: string) {
    setVisao('mensal')
    setEscolhido(novo >= mesAtual ? null : novo)
    setDiaEscolhido(null)
  }

  function escolherDia(novo: string | null) {
    // As setas da faixa podem passar para outro mês.
    if (novo) setEscolhido(novo.slice(0, 7) === mesAtual ? null : novo.slice(0, 7))
    setDiaEscolhido(novo)
  }

  function mover(sentido: 1 | -1) {
    if (visao === 'periodo') {
      setLivre(moverIntervalo(intervalo, sentido, hoje))
      return
    }
    setMesDoAno(null)
    const novo = somarMeses(mes, visao === 'mensal' ? sentido : 12 * sentido)
    setEscolhido(novo >= mesAtual ? null : novo)
    setDiaEscolhido(null)
  }

  const noPeriodoAtual =
    visao === 'periodo' ? intervalo.fim >= hoje : visao === 'anual' ? ano === hoje.slice(0, 4) : mes === mesAtual

  function voltar() {
    if (dia) return { nome: 'Ver o mês inteiro', aoClicar: () => setDiaEscolhido(null) }
    if (mesFiltrado) return { nome: 'Ver o ano inteiro', aoClicar: () => setMesDoAno(null) }
    if (noPeriodoAtual) return undefined
    return visao === 'periodo'
      ? { nome: 'Voltar para hoje', aoClicar: () => setLivre(ultimosDias(diasNoIntervalo(intervalo), hoje)) }
      : { nome: 'Voltar para hoje', aoClicar: () => setEscolhido(null) }
  }

  function detalheDosGastos(): string {
    if (visao === 'anual' && !mesFiltrado) {
      const meses = resumoPorMes(lancamentos, ano).filter((m) => m.temRegistro).length
      return meses > 0
        ? `Média de ${reais(Math.round(gastos / meses))} por mês com registros`
        : 'Nenhum registro no ano'
    }
    return ganhos > 0
      ? `${Math.round((gastos / ganhos) * 100)}% do que você ganhou ${nomeDoPeriodo}`
      : `Nenhum ganho registrado ${nomeDoPeriodo}`
  }

  const titulo =
    visao === 'mensal'
      ? formatarData(dataDaChave(`${mes}-01`), { month: 'long', year: 'numeric' })
      : visao === 'anual'
        ? ano
        : `${diaCurto(intervalo.inicio)} a ${diaCurto(intervalo.fim)}`
  const nomeDoMesFiltrado =
    mesFiltrado && formatarData(dataDaChave(`${mesFiltrado}-01`), { month: 'long', year: 'numeric' })

  const detalhe = (extra?: ReactNode) => (
    <MensalTela
      key={visao}
      nomeDoPeriodo={nomeDoPeriodo}
      arquivo={
        visao === 'periodo'
          ? `${intervalo.inicio}-a-${intervalo.fim}`
          : visao === 'anual'
            ? (mesFiltrado ?? ano)
            : (dia ?? mes)
      }
      lancamentos={lancamentos}
      fixos={visao === 'anual' ? [] : livro.fixos}
      filtro={filtro}
      aoFiltrar={setFiltro}
      aoEditar={(lancamento) => setJanela({ tipo: 'lancamento', lancamento })}
      extra={extra}
    />
  )

  return (
    <PaginaModulo
      visao={visao}
      titulo="Finanças"
      descricao={`Seu dinheiro ${nomeDoPeriodo}`}
      acoes={
        <GrupoAcoes
          aoCriar={() => setJanela({ tipo: 'lancamento' })}
          aoImportar={() => setJanela({ tipo: 'importar' })}
          aoAbrirCategorias={() => setJanela({ tipo: 'categorias' })}
        />
      }
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        <GrupoPeriodo
          visao={visao}
          titulo={titulo}
          aoMudarVisao={setVisao}
          aoAnterior={() => mover(-1)}
          aoProximo={noPeriodoAtual ? undefined : () => mover(1)}
          voltar={voltar()}
        >
          {visao === 'mensal' && (
            <FaixaDeDias
              mes={mes}
              hoje={hoje}
              dia={dia}
              comLancamento={new Set(livro.lancamentos.map((l) => l.data))}
              aoEscolher={escolherDia}
            />
          )}
          {visao === 'anual' && (
            <FaixaDeMeses ano={ano} mesAtual={mesAtual} escolhido={mesFiltrado} aoEscolher={setMesDoAno} />
          )}
          {visao === 'periodo' && <DatasDoPeriodo intervalo={intervalo} hoje={hoje} aoMudar={setLivre} />}
        </GrupoPeriodo>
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
          sx={{
            display: 'grid',
            gap: 2.5,
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: '1.35fr 1fr 1fr 1fr' },
          }}
        >
          <Indicador
            destaque
            nome={`Em caixa ${quando}`}
            valor={reais(saldosMostrados.caixa)}
            detalhe={quando === 'hoje' ? 'Disponível para Pix agora' : 'No fim do dia'}
            acao={
              !semDados && quando === 'hoje' && (
                <Button size="small" sx={{ mt: 1, ml: -0.75 }} onClick={() => setJanela({ tipo: 'saldos' })}>
                  Ajustar saldos
                </Button>
              )
            }
          />
          <IndicadorFatura
            livro={livro}
            dia={dia ?? hoje}
            quando={quando}
            caixa={saldosMostrados.caixa}
            acoes={
              quando === 'hoje'
                ? {
                    aoPagar: (faturaAPagar) => setJanela({ tipo: 'lancamento', faturaAPagar }),
                    aoAbrirDatas: () => setJanela({ tipo: 'cartao' }),
                  }
                : undefined
            }
          />
          <Indicador
            nome={`Total investido ${quando}`}
            valor={reais(saldosMostrados.investido)}
            detalhe="Caixinhas e outros investimentos"
          />
          <Indicador
            nome={nomeDoMesFiltrado ? `Gasto em ${nomeDoMesFiltrado.toLowerCase()}` : `Gasto ${nomeDoPeriodo}`} valor={reais(gastos)} detalhe={detalheDosGastos()} />
        </Box>
        {visao === 'anual' ? (
          <Suspense fallback={null}>
            <AnualTela
              ano={ano}
              lancamentos={doIntervalo}
              mesEscolhido={mesFiltrado}
              aoEscolherMes={(novo) => novo <= mesAtual && setMesDoAno(novo === mesFiltrado ? null : novo)}
            >
              {(destaques) =>
                mesFiltrado ? (
                  <MesDoAno
                    key={mesFiltrado}
                    nome={nomeDoMesFiltrado ?? ''}
                    aoAbrir={() => abrirMes(mesFiltrado)}
                    aoFechar={() => setMesDoAno(null)}
                  >
                    {detalhe()}
                  </MesDoAno>
                ) : (
                  detalhe(destaques)
                )
              }
            </AnualTela>
          </Suspense>
        ) : (
          detalhe(
            visao === 'mensal' && !dia && (
              <>
                {temLimites && <LimitesDoMes lancamentos={lancamentos} limites={livro.limites} />}
                {mes === mesAtual && !semDados && <PrevisaoDoMes livro={livro} hoje={hoje} />}
                {mes === mesAtual && parcelas.length > 0 && <ParcelasFuturas meses={parcelas} />}
              </>
            ),
          )
        )}
      </Box>
      {janela?.tipo === 'saldos' && (
        <SaldosDialog atuais={saldos} aoFechar={() => setJanela(null)} />
      )}
      {janela?.tipo === 'cartao' && <DatasDoCartaoDialog datas={livro.cartao} aoFechar={() => setJanela(null)} />}
      {janela?.tipo === 'categorias' && <CategoriasDialog aoFechar={() => setJanela(null)} />}
      {janela?.tipo === 'importar' && (
        <ImportarDialog
          hoje={hoje}
          aoFechar={() => setJanela(null)}
          aoImportar={(mesImportado) => abrirMes(mesImportado || mesAtual)}
        />
      )}
      {janela?.tipo === 'lancamento' && (
        <LancamentoDialog
          hoje={hoje}
          dataInicial={dia ?? hoje}
          lancamento={janela.lancamento}
          faturaAPagar={janela.faturaAPagar}
          aoFechar={() => setJanela(null)}
        />
      )}
    </PaginaModulo>
  )
}
