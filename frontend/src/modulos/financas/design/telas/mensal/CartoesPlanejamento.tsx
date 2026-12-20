import { Box, Button, ButtonBase, LinearProgress, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { formatarReais } from '../../../dominio/dinheiro'
import {
  parcelamentosEmAberto,
  parcelasPorMes,
  previsaoDoMes,
  progressoDaMeta,
  resumoDosLimites,
  type SituacaoLimite,
} from '../../../dominio/planejamento'
import type { Lancamento, Livro, Meta } from '../../../dominio/tipos'
import { BarrasHorizontais } from '../../componentes/BarrasHorizontais'
import { CORES } from '../../cores'

const mesCurto = (mes: string) =>
  dataDaChave(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '')

const COR_SITUACAO: Record<SituacaoLimite, string> = { ok: 'success.main', perto: 'warning.main', passou: 'error.main' }
const TEXTO_SITUACAO: Record<SituacaoLimite, string | null> = { ok: null, perto: 'Perto do limite', passou: 'Passou do limite' }

function Barra({ valor, cor }: { valor: number; cor: string }) {
  return (
    <LinearProgress
      variant="determinate"
      value={Math.min(100, valor)}
      sx={{ height: 8, borderRadius: 4, bgcolor: 'action.hover', '& .MuiLinearProgress-bar': { bgcolor: cor, borderRadius: 4 } }}
    />
  )
}

// ---------------------------------------------------------------- Limites

interface LimitesProps {
  livro: Livro
  mes: string
  hoje: string
  lancamentos: Lancamento[]
  selecionada: string | null
  aoEscolher: (categoria: string) => void
  aoEditar: () => void
}

/** "Quanto ainda posso gastar": o total e cada categoria com limite. */
export function LimitesDoMes({ livro, mes, hoje, lancamentos, selecionada, aoEscolher, aoEditar }: LimitesProps) {
  const resumo = resumoDosLimites(livro.limites, lancamentos, mes, hoje)
  const noMesAtual = hoje.startsWith(`${mes}-`)

  if (!resumo) {
    if (!noMesAtual) return null
    return (
      <Cartao>
        <Typography variant="h2" sx={{ mb: 0.5 }}>
          Quanto ainda posso gastar
        </Typography>
        <Typography color="textSecondary" sx={{ mb: 1.5 }}>
          Defina um limite por mês para as categorias e acompanhe quanto ainda pode gastar até o fim do mês.
        </Typography>
        <Button variant="outlined" onClick={aoEditar}>
          Definir limites
        </Button>
      </Cartao>
    )
  }

  const passou = resumo.restante < 0
  return (
    <Cartao>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1 }}>
        <Typography variant="h2">{noMesAtual ? 'Quanto ainda posso gastar' : 'Limites do mês'}</Typography>
        <Button size="small" onClick={aoEditar}>
          Editar limites
        </Button>
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 1, mb: 1 }}>
        <Box>
          <Typography
            sx={{ fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.2, color: passou ? 'error.main' : 'primary.main' }}
          >
            {formatarReais(Math.abs(resumo.restante))}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {passou ? 'Acima' : 'Restam'} de um limite de {formatarReais(resumo.limite)}
          </Typography>
        </Box>
        {resumo.porDia !== null && !passou && (
          <Box sx={{ textAlign: 'right' }}>
            <Typography sx={{ fontWeight: 700 }}>{formatarReais(resumo.porDia)} por dia</Typography>
            <Typography variant="body2" color="textSecondary">
              nos {resumo.diasRestantes} {resumo.diasRestantes === 1 ? 'dia que falta' : 'dias que faltam'}
            </Typography>
          </Box>
        )}
      </Box>
      <Barra valor={(resumo.gasto / resumo.limite) * 100} cor={passou ? 'error.main' : 'primary.main'} />
      <Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 2, p: 0 }}>
        {resumo.linhas.map((linha) => (
          <Box component="li" key={linha.categoria}>
            <ButtonBase
              aria-pressed={selecionada === linha.categoria}
              onClick={() => aoEscolher(linha.categoria)}
              sx={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                py: 1,
                px: 0.75,
                mx: -0.75,
                borderRadius: 1,
                bgcolor: selecionada === linha.categoria ? 'action.selected' : 'transparent',
                '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
                <Typography component="span">{linha.categoria}</Typography>
                <Typography component="span" variant="body2" sx={{ color: COR_SITUACAO[linha.situacao], fontWeight: 600 }}>
                  {TEXTO_SITUACAO[linha.situacao] ??
                    `${linha.restante >= 0 ? 'Restam' : 'Passou'} ${formatarReais(Math.abs(linha.restante))}`}
                </Typography>
              </Box>
              <Barra valor={(linha.gasto / linha.limite) * 100} cor={COR_SITUACAO[linha.situacao]} />
              <Typography component="span" variant="body2" color="textSecondary" sx={{ display: 'block', mt: 0.5 }}>
                Gastou {formatarReais(linha.gasto)} de {formatarReais(linha.limite)}
                {linha.situacao !== 'ok' &&
                  ` · ${linha.restante >= 0 ? 'restam' : 'passou'} ${formatarReais(Math.abs(linha.restante))}`}
              </Typography>
            </ButtonBase>
          </Box>
        ))}
      </Box>
    </Cartao>
  )
}

// ---------------------------------------------------------------- Previsão

function LinhaConta({ nome, valor, sinal }: { nome: string; valor: number; sinal: '+' | '−' | '' }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.5 }}>
      <Typography color="textSecondary">{nome}</Typography>
      <Typography sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {sinal} {formatarReais(valor)}
      </Typography>
    </Box>
  )
}

/** Quanto deve haver em caixa no fim do mês atual. */
export function PrevisaoDoMes({ livro, hoje }: { livro: Livro; hoje: string }) {
  const p = previsaoDoMes(livro, hoje)
  const fim = dataDaChave(p.fim).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
  const negativo = p.caixaPrevisto < 0
  const explicacao = {
    ritmo: 'Gastos variáveis no ritmo do mês até hoje.',
    limites: 'Gastos variáveis: o que ainda falta dos seus limites.',
    nenhuma: 'Sem gastos variáveis neste mês para estimar o resto.',
  }[p.base]

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 0.5 }}>
        Previsão para {fim}
      </Typography>
      <Typography
        sx={{ fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.3, color: negativo ? 'error.main' : 'text.primary' }}
      >
        {negativo && '−'}
        {formatarReais(Math.abs(p.caixaPrevisto))}
      </Typography>
      <Typography variant="body2" color={negativo ? 'error' : 'textSecondary'} sx={{ mb: 1.5 }}>
        {negativo ? 'O caixa deve ficar negativo antes do fim do mês.' : 'Em caixa no último dia do mês, se nada mudar.'}
      </Typography>
      <LinhaConta nome="Em caixa hoje" valor={p.caixaHoje} sinal="" />
      {p.aReceber > 0 && <LinhaConta nome="Fixos a receber" valor={p.aReceber} sinal="+" />}
      {p.aPagar > 0 && <LinhaConta nome="Fixos a pagar" valor={p.aPagar} sinal="−" />}
      {p.variaveisEsperados > 0 && <LinhaConta nome="Gastos variáveis esperados" valor={p.variaveisEsperados} sinal="−" />}
      <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
        {explicacao}
      </Typography>
    </Cartao>
  )
}

// ---------------------------------------------------------------- Parcelas

/** Compras parceladas com parcelas depois deste mês e quanto delas cai em cada mês. */
export function Parcelas({ todos, mes }: { todos: Lancamento[]; mes: string }) {
  const abertos = parcelamentosEmAberto(todos, mes)
  if (abertos.length === 0) return null
  const total = abertos.reduce((soma, p) => soma + p.falta, 0)
  const proximos = parcelasPorMes(abertos, mes).filter((m) => m.valor > 0)

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 0.5 }}>
        Compras parceladas
      </Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
        {formatarReais(total)} ainda a pagar depois deste mês.
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {abertos.map((p) => (
          <Box
            component="li"
            key={`${p.nome}-${p.valorDaParcela}-${p.totalDeParcelas}`}
            sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderTop: 1, borderColor: 'divider' }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ overflowWrap: 'anywhere' }}>{p.nome}</Typography>
              <Typography variant="body2" color="textSecondary">
                Parcela {p.parcelaAtual} de {p.totalDeParcelas} · {formatarReais(p.valorDaParcela)} por mês · até{' '}
                {mesCurto(p.terminaEm)}
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'right', flex: 'none' }}>
              <Typography sx={{ fontWeight: 600 }}>{formatarReais(p.falta)}</Typography>
              <Typography variant="body2" color="textSecondary">
                falta
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
      {proximos.length > 0 && (
        <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
          <Typography color="textSecondary" sx={{ mb: 1.5 }}>
            Já comprometido nos próximos meses
          </Typography>
          <BarrasHorizontais
            barras={proximos.map((m) => ({ nome: mesCurto(m.mes), valor: m.valor, cor: CORES.gastos }))}
          />
        </Box>
      )}
    </Cartao>
  )
}

// ---------------------------------------------------------------- Metas

interface MetasProps {
  livro: Livro
  hoje: string
  aoCriar: () => void
  aoEditar: (meta: Meta) => void
}

/** Progresso de cada meta e quanto guardar por mês para chegar no prazo. */
export function Metas({ livro, hoje, aoCriar, aoEditar }: MetasProps) {
  if (livro.metas.length === 0) return null
  return (
    <Cartao>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1 }}>
        <Typography variant="h2">Metas</Typography>
        <Button size="small" onClick={aoCriar}>
          Nova meta
        </Button>
      </Box>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {livro.metas.map((meta) => {
          const p = progressoDaMeta(meta, livro.lancamentos, hoje)
          const situacao = p.alcancada
            ? 'Meta alcançada.'
            : p.atrasada
              ? `O prazo passou. Faltam ${formatarReais(p.falta)}.`
              : `Guarde ${formatarReais(p.porMes ?? 0)} por mês até ${mesCurto(meta.prazo)}.`
          return (
            <Box component="li" key={meta.id}>
              <ButtonBase
                onClick={() => aoEditar(meta)}
                aria-label={`${meta.nome}: ${p.porcentagem}%. ${situacao} Editar meta`}
                sx={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  py: 1.25,
                  px: 0.75,
                  mx: -0.75,
                  borderTop: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
                  <Typography component="span" sx={{ fontWeight: 600 }}>
                    {meta.nome}
                  </Typography>
                  <Typography component="span" variant="body2" color="textSecondary">
                    {formatarReais(p.guardado)} de {formatarReais(meta.alvo)}
                  </Typography>
                </Box>
                <Barra
                  valor={p.porcentagem}
                  cor={p.alcancada ? 'success.main' : p.atrasada ? 'error.main' : CORES.investido}
                />
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ display: 'block', mt: 0.5, color: p.atrasada ? 'error.main' : 'text.secondary' }}
                >
                  {p.porcentagem}% · {situacao}
                </Typography>
              </ButtonBase>
            </Box>
          )
        })}
      </Box>
    </Cartao>
  )
}
