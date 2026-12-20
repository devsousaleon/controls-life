import { lazy, Suspense, useState } from 'react'
import { Alert, Box, Button, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { Indicador } from '../../../compartilhado/design/Indicador'
import { PaginaModulo } from '../../../compartilhado/design/PaginaModulo'
import { dataDaChave, formatarData, somarMeses } from '../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { formatarReais } from '../dominio/dinheiro'
import { lancamentosDe, resumir, resumoPorMes, saldosAtuais } from '../dominio/resumo'
import type { Lancamento } from '../dominio/tipos'
import { useFinancas, useLancarFixos } from '../funcionalidades/useFinancas'
import { ImportarDialog } from './componentes/ImportarDialog'
import { LancamentoDialog } from './componentes/LancamentoDialog'
import { SaldosDialog } from './componentes/SaldosDialog'
import { MensalTela } from './telas/mensal/MensalTela'

// Carregada só ao abrir, porque traz a biblioteca de gráficos.
const AnualTela = lazy(() => import('./telas/anual/AnualTela'))

type Visao = 'mensal' | 'anual'
type Janela = { tipo: 'saldos' } | { tipo: 'importar' } | { tipo: 'lancamento'; lancamento?: Lancamento }

function detalheDosGastos(lancamentos: Lancamento[], visao: Visao, ano: string): string {
  const { ganhos, gastos } = resumir(lancamentos)
  if (visao === 'mensal') {
    return ganhos > 0
      ? `${Math.round((gastos / ganhos) * 100)}% do que você ganhou no mês`
      : 'Nenhum ganho registrado no mês'
  }
  const meses = resumoPorMes(lancamentos, ano).filter((m) => m.temRegistro).length
  return meses > 0
    ? `Média de ${formatarReais(Math.round(gastos / meses))} por mês com registros`
    : 'Nenhum registro no ano'
}

export function FinancasTela() {
  const { dia: hoje } = useAgora()
  const livro = useFinancas()
  useLancarFixos(hoje)
  const [visao, setVisao] = useState<Visao>('mensal')
  // Enquanto a pessoa não navega, acompanha o mês atual.
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [janela, setJanela] = useState<Janela | null>(null)

  const mesAtual = hoje.slice(0, 7)
  const mes = escolhido ?? mesAtual
  const ano = mes.slice(0, 4)
  const periodo = visao === 'mensal' ? mes : ano
  const titulo =
    visao === 'mensal' ? formatarData(dataDaChave(`${mes}-01`), { month: 'long', year: 'numeric' }) : ano

  const lancamentos = lancamentosDe(livro.lancamentos, periodo)
  const saldos = saldosAtuais(livro)
  const semDados =
    livro.lancamentos.length === 0 && livro.inicial.caixa === 0 && livro.inicial.investido === 0
  const noPeriodoAtual = periodo === mesAtual.slice(0, periodo.length)

  function mover(sentido: 1 | -1) {
    const novo = somarMeses(mes, visao === 'mensal' ? sentido : 12 * sentido)
    setEscolhido(novo >= mesAtual ? null : novo)
  }

  return (
    <PaginaModulo
      titulo={titulo}
      descricao={visao === 'mensal' ? 'Seu dinheiro neste mês' : 'Seu dinheiro neste ano'}
      acoes={
        <>
          <Box>
            <Button onClick={() => mover(-1)}>{visao === 'mensal' ? 'Mês' : 'Ano'} anterior</Button>
            <Button disabled={noPeriodoAtual} onClick={() => mover(1)}>
              Próximo {visao === 'mensal' ? 'mês' : 'ano'}
            </Button>
          </Box>
          <ToggleButtonGroup
            exclusive
            size="small"
            color="primary"
            value={visao}
            aria-label="Período das finanças"
            onChange={(_, nova: Visao | null) => nova && setVisao(nova)}
          >
            <ToggleButton value="mensal" sx={{ px: 2 }}>
              Mensal
            </ToggleButton>
            <ToggleButton value="anual" sx={{ px: 2 }}>
              Anual
            </ToggleButton>
          </ToggleButtonGroup>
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
            valor={formatarReais(resumir(lancamentos).gastos)}
            detalhe={detalheDosGastos(lancamentos, visao, ano)}
          />
        </Box>
        {visao === 'mensal' ? (
          <MensalTela
            mes={mes}
            lancamentos={lancamentos}
            fixos={livro.fixos}
            aoEditar={(lancamento) => setJanela({ tipo: 'lancamento', lancamento })}
          />
        ) : (
          <Suspense fallback={null}>
            <AnualTela ano={ano} lancamentos={lancamentos} />
          </Suspense>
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
