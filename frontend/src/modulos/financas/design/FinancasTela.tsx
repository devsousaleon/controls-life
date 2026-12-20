import { lazy, Suspense, useEffect, useState } from 'react'
import { Alert, Box, Button, Menu, MenuItem, Tab, Tabs, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { Indicador } from '../../../compartilhado/design/Indicador'
import { PaginaModulo } from '../../../compartilhado/design/PaginaModulo'
import { dataDaChave, somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { compararAnos, mediaDosMesesAnteriores, taxaDePoupanca } from '../dominio/analise'
import { formatarReais } from '../dominio/dinheiro'
import { lancamentosDe, resumir, resumoPorMes, saldosAtuais, type ResumoPeriodo } from '../dominio/resumo'
import type { Lancamento, Meta } from '../dominio/tipos'
import { useFinancas, useLancarFixos } from '../funcionalidades/useFinancas'
import { CategoriasDialog } from './componentes/CategoriasDialog'
import { ImportarDialog } from './componentes/ImportarDialog'
import { LancamentoDialog } from './componentes/LancamentoDialog'
import { LimitesDialog } from './componentes/LimitesDialog'
import { MetaDialog } from './componentes/MetaDialog'
import { FaixaPeriodos, teclaDeNavegacao, TituloPeriodo, type Visao } from './componentes/NavegacaoPeriodo'
import { SaldosDialog } from './componentes/SaldosDialog'
import { Variacao } from './componentes/Variacao'
import { MensalTela } from './telas/mensal/MensalTela'
import { RecorrenciasTela } from './telas/recorrencias/RecorrenciasTela'

// Carregada só ao abrir, porque traz a biblioteca de gráficos.
const AnualTela = lazy(() => import('./telas/anual/AnualTela'))
const OrcamentoTela = lazy(() => import('./telas/orcamento/OrcamentoTela'))

/** O que a tela mostra do período. Recorrências e Orçamento são sempre do mês. */
type Lente = 'resumo' | 'recorrencias' | 'orcamento'

const DESCRICOES: Record<Lente, string> = {
  resumo: '',
  recorrencias: 'O que se repete todo mês no seu dinheiro',
  orcamento: 'Quanto ainda dá para gastar em cada categoria',
}

type Janela =
  | { tipo: 'saldos' }
  | { tipo: 'importar' }
  | { tipo: 'lancamento'; lancamento?: Lancamento }
  | { tipo: 'categorias' }
  | { tipo: 'limites' }
  | { tipo: 'meta'; meta?: Meta }

/** O que fica no menu "Organizar". */
const OPCOES_ORGANIZAR: { janela: Janela; nome: string }[] = [
  { janela: { tipo: 'categorias' }, nome: 'Categorias' },
  { janela: { tipo: 'limites' }, nome: 'Limites por categoria' },
  { janela: { tipo: 'meta' }, nome: 'Nova meta' },
  { janela: { tipo: 'saldos' }, nome: 'Ajustar saldos e conferências' },
]

/** "20 de dez." a partir de "12-20". */
const diaEMes = (mesDia: string) =>
  dataDaChave(`2000-${mesDia}`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })

const nomeDoMes = (mes: string) => dataDaChave(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'long' })

/** Compara os gastos com a média dos meses anteriores, ou com o que se ganhou, se não há média. */
function detalheDosGastosNoMes(resumo: ResumoPeriodo, media: ReturnType<typeof mediaDosMesesAnteriores>): string {
  if (media && media.gastos > 0) {
    const diferenca = resumo.gastos - media.gastos
    const meses = media.meses === 1 ? 'do último mês' : `dos últimos ${media.meses} meses`
    if (Math.abs(diferenca) < 100) return `Na média ${meses}`
    return `${formatarReais(Math.abs(diferenca))} ${diferenca > 0 ? 'acima' : 'abaixo'} da média ${meses}`
  }
  return resumo.ganhos > 0
    ? `${Math.round((resumo.gastos / resumo.ganhos) * 100)}% do que você ganhou no mês`
    : 'Nenhum ganho registrado no mês'
}

function detalheDoLucro(resumo: ResumoPeriodo): string {
  const taxa = taxaDePoupanca(resumo)
  const partes = [taxa === null ? 'Nenhum ganho registrado' : `${taxa}% do que entrou`]
  if (resumo.investido > 0) partes.push(`${formatarReais(resumo.investido)} foi investido`)
  return partes.join(', ')
}

export function FinancasTela() {
  const { dia: hoje } = useAgora()
  const livro = useFinancas()
  useLancarFixos(hoje)
  const [visao, setVisao] = useState<Visao>('mensal')
  const [lente, setLente] = useState<Lente>('resumo')
  // Enquanto a pessoa não navega, acompanha o mês atual.
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [janela, setJanela] = useState<Janela | null>(null)
  const [menu, setMenu] = useState<HTMLElement | null>(null)

  const mesAtual = hoje.slice(0, 7)
  const mes = escolhido ?? mesAtual
  const ano = mes.slice(0, 4)
  const periodo = visao === 'mensal' ? mes : ano
  const primeiroAno = livro.lancamentos.reduce((menor, l) => (l.data < menor ? l.data : menor), mesAtual).slice(0, 4)
  const anos = Array.from({ length: Number(mesAtual.slice(0, 4)) - Number(primeiroAno) + 1 }, (_, i) =>
    String(Number(primeiroAno) + i),
  )

  const lancamentos = lancamentosDe(livro.lancamentos, periodo)
  const resumo = resumir(lancamentos)
  const lucro = resumo.ganhos - resumo.gastos
  const saldos = saldosAtuais(livro)
  const semDados =
    livro.lancamentos.length === 0 && livro.inicial.caixa === 0 && livro.inicial.investido === 0
  const noPeriodoAtual = periodo === mesAtual.slice(0, periodo.length)

  // Base de comparação: o mês anterior na visão mensal, o mesmo período do ano anterior na anual.
  const mesAnterior = somarMeses(mes, -1)
  const comparacaoAnual = visao === 'anual' ? compararAnos(livro.lancamentos, ano, hoje) : null
  const anterior = comparacaoAnual?.anterior ?? resumir(lancamentosDe(livro.lancamentos, mesAnterior))
  const temAnterior = comparacaoAnual
    ? comparacaoAnual.temAnterior
    : lancamentosDe(livro.lancamentos, mesAnterior).length > 0
  const referencia = comparacaoAnual
    ? comparacaoAnual.ate
      ? `${comparacaoAnual.anoAnterior} até ${diaEMes(comparacaoAnual.ate)}`
      : comparacaoAnual.anoAnterior
    : nomeDoMes(mesAnterior)
  const media = visao === 'mensal' ? mediaDosMesesAnteriores(livro.lancamentos, mes) : null
  const mesesComRegistro = resumoPorMes(lancamentos, ano).filter((m) => m.temRegistro).length

  function irPara(novo: string) {
    setEscolhido(novo >= mesAtual ? null : novo)
  }

  function mover(sentido: 1 | -1) {
    irPara(somarMeses(mes, visao === 'mensal' ? sentido : 12 * sentido))
  }

  // ← e → trocam de período quando nenhuma janela está aberta.
  useEffect(() => {
    if (janela) return
    function aoTeclar(evento: KeyboardEvent) {
      const sentido = teclaDeNavegacao(evento)
      if (!sentido) return
      const novo = somarMeses(mes, visao === 'mensal' ? sentido : 12 * sentido)
      if (novo > mesAtual) return
      evento.preventDefault()
      setEscolhido(novo >= mesAtual ? null : novo)
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [janela, mes, visao, mesAtual])

  function abrirMes(novo: string) {
    setVisao('mensal')
    setLente('resumo')
    irPara(novo)
  }

  return (
    <PaginaModulo
      titulo={<TituloPeriodo visao={visao} mes={mes} mesAtual={mesAtual} anos={anos} aoEscolher={irPara} />}
      descricao={DESCRICOES[lente] || (visao === 'mensal' ? 'Seu dinheiro neste mês' : 'Seu dinheiro neste ano')}
      acoes={
        <>
          {!noPeriodoAtual && (
            <Button onClick={() => setEscolhido(null)}>{visao === 'mensal' ? 'Ir para o mês atual' : 'Ir para o ano atual'}</Button>
          )}
          <ToggleButtonGroup
            exclusive
            size="small"
            color="primary"
            value={visao}
            aria-label="Período das finanças"
            onChange={(_, nova: Visao | null) => {
              if (!nova) return
              setVisao(nova)
              if (nova === 'anual') setLente('resumo')
            }}
          >
            <ToggleButton value="mensal" sx={{ px: 2 }}>
              Mensal
            </ToggleButton>
            <ToggleButton value="anual" sx={{ px: 2 }}>
              Anual
            </ToggleButton>
          </ToggleButtonGroup>
          <Button
            variant="outlined"
            aria-haspopup="menu"
            aria-expanded={menu !== null}
            onClick={(e) => setMenu(e.currentTarget)}
          >
            Organizar ▾
          </Button>
          <Menu anchorEl={menu} open={menu !== null} onClose={() => setMenu(null)}>
            {OPCOES_ORGANIZAR.map(({ janela: opcao, nome }) => (
              <MenuItem
                key={nome}
                onClick={() => {
                  setMenu(null)
                  setJanela(opcao)
                }}
              >
                {nome}
              </MenuItem>
            ))}
          </Menu>
          <Button variant="outlined" onClick={() => setJanela({ tipo: 'importar' })}>
            Importar do banco
          </Button>
          <Button variant="contained" onClick={() => setJanela({ tipo: 'lancamento' })}>
            Novo lançamento
          </Button>
        </>
      }
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        <Tabs
          value={lente}
          onChange={(_, nova: Lente) => {
            setLente(nova)
            if (nova !== 'resumo') setVisao('mensal')
          }}
          variant="scrollable"
          allowScrollButtonsMobile
          aria-label="O que ver"
          sx={{ borderBottom: 1, borderColor: 'divider', minHeight: 44, '& .MuiTab-root': { minHeight: 44, fontWeight: 600, textTransform: 'none', fontSize: '0.95rem' } }}
        >
          <Tab value="resumo" label="Resumo" />
          <Tab value="recorrencias" label="Recorrências" />
          <Tab value="orcamento" label="Orçamento" />
        </Tabs>
        <FaixaPeriodos
          visao={visao}
          mes={mes}
          mesAtual={mesAtual}
          anos={anos}
          meses={resumoPorMes(livro.lancamentos, ano)}
          aoEscolher={irPara}
          aoMover={mover}
        />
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
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: '1.3fr 1fr 1fr 1fr' },
          }}
        >
          <Indicador
            destaque
            nome="Em caixa hoje"
            valor={formatarReais(saldos.caixa)}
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
            valor={formatarReais(saldos.investido)}
            detalhe="Caixinhas e outros investimentos"
          />
          <Indicador
            nome={visao === 'mensal' ? 'Gasto no mês' : 'Gasto no ano'}
            valor={formatarReais(resumo.gastos)}
            detalhe={
              visao === 'mensal'
                ? detalheDosGastosNoMes(resumo, media)
                : mesesComRegistro > 0
                  ? `Média de ${formatarReais(Math.round(resumo.gastos / mesesComRegistro))} por mês com registros`
                  : 'Nenhum registro no ano'
            }
            acao={
              temAnterior && (
                <Variacao atual={resumo.gastos} anterior={anterior.gastos} referencia={referencia} subirEhBom={false} />
              )
            }
          />
          <Indicador
            nome={`${lucro < 0 ? 'Prejuízo' : 'Lucro'} no ${visao === 'mensal' ? 'mês' : 'ano'}`}
            valor={formatarReais(Math.abs(lucro))}
            detalhe={detalheDoLucro(resumo)}
            acao={
              temAnterior && (
                <Variacao
                  atual={lucro}
                  anterior={anterior.ganhos - anterior.gastos}
                  referencia={referencia}
                  subirEhBom
                />
              )
            }
          />
        </Box>
        {lente === 'recorrencias' ? (
          <RecorrenciasTela livro={livro} mes={mes} hoje={hoje} />
        ) : lente === 'orcamento' ? (
          <Suspense fallback={null}>
            <OrcamentoTela livro={livro} mes={mes} hoje={hoje} aoEditarLimites={() => setJanela({ tipo: 'limites' })} />
          </Suspense>
        ) : visao === 'mensal' ? (
          <MensalTela
            mes={mes}
            hoje={hoje}
            livro={livro}
            lancamentos={lancamentos}
            aoEditar={(lancamento) => setJanela({ tipo: 'lancamento', lancamento })}
            aoEditarLimites={() => setJanela({ tipo: 'limites' })}
            aoCriarMeta={() => setJanela({ tipo: 'meta' })}
            aoEditarMeta={(meta) => setJanela({ tipo: 'meta', meta })}
          />
        ) : (
          <Suspense fallback={null}>
            <AnualTela
              ano={ano}
              mesAtual={mesAtual}
              livro={livro}
              lancamentos={lancamentos}
              comparacao={comparacaoAnual!}
              aoAbrirMes={abrirMes}
            />
          </Suspense>
        )}
      </Box>
      {janela?.tipo === 'saldos' && (
        <SaldosDialog hoje={hoje} atuais={saldos} conferencias={livro.conferencias} aoFechar={() => setJanela(null)} />
      )}
      {janela?.tipo === 'categorias' && <CategoriasDialog aoFechar={() => setJanela(null)} />}
      {janela?.tipo === 'limites' && <LimitesDialog mes={mesAtual} aoFechar={() => setJanela(null)} />}
      {janela?.tipo === 'meta' && <MetaDialog hoje={hoje} meta={janela.meta} aoFechar={() => setJanela(null)} />}
      {janela?.tipo === 'importar' && (
        <ImportarDialog
          hoje={hoje}
          aoFechar={() => setJanela(null)}
          aoImportar={(mesImportado) => {
            setVisao('mensal')
            setEscolhido(mesImportado && mesImportado < mesAtual ? mesImportado : null)
          }}
        />
      )}
      {janela?.tipo === 'lancamento' && (
        <LancamentoDialog
          hoje={hoje}
          lancamento={janela.lancamento}
          aoFechar={() => setJanela(null)}
        />
      )}
    </PaginaModulo>
  )
}
