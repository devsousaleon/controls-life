import { Alert, Box, Button, Typography } from '@mui/material'
import { LineChart } from '@mui/x-charts/LineChart'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { formatarReais } from '../../../dominio/dinheiro'
import { corDaCategoria } from '../../../dominio/organizacao'
import {
  mesesAnterioresDoOrcamento,
  orcamentoDoMes,
  sugestoesDeLimite,
  type LinhaOrcamento,
  type Orcamento,
} from '../../../dominio/orcamento'
import type { SituacaoLimite } from '../../../dominio/planejamento'
import type { Livro } from '../../../dominio/tipos'
import { definirLimites } from '../../../funcionalidades/acoes'
import { CORES } from '../../cores'

interface Props {
  livro: Livro
  mes: string
  hoje: string
  aoEditarLimites: () => void
}

const COR_SITUACAO: Record<SituacaoLimite, string> = { ok: 'success.main', perto: 'warning.main', passou: 'error.main' }
const BARRA_SITUACAO: Record<SituacaoLimite, string> = { ok: CORES.ganhos, perto: CORES.lucro, passou: CORES.gastos }
const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const nomeDoMes = (mes: string) =>
  dataDaChave(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'long' }).replace(/^./, (c) => c.toUpperCase())

/** Barra de quanto do limite foi usado, com uma marca de quanto do mês já passou. */
function Barra({ usado, marca, cor, altura = 8 }: { usado: number; marca: number; cor: string; altura?: number }) {
  return (
    <Box sx={{ position: 'relative', height: altura, borderRadius: 99, bgcolor: 'action.hover' }}>
      <Box sx={{ height: '100%', width: `${Math.min(100, usado * 100)}%`, borderRadius: 99, bgcolor: cor }} />
      {marca > 0 && marca < 1 && (
        <Box sx={{ position: 'absolute', top: -4, bottom: -4, left: `${marca * 100}%`, width: 2, bgcolor: 'text.primary' }} />
      )}
    </Box>
  )
}

function detalheDaCategoria(linha: LinhaOrcamento): string {
  if (linha.restante < 0) return `${formatarReais(-linha.restante)} acima do limite`
  if (linha.projecao === null) return `Sobraram ${formatarReais(linha.restante)}`
  const partes: string[] = []
  if (linha.aCair > 0) partes.push(`Ainda caem ${formatarReais(linha.aCair)} de contas que se repetem.`)
  if (linha.projecao > linha.limite) partes.push(`No ritmo, fecha em ${formatarReais(linha.projecao)}.`)
  partes.push(
    linha.porDia === 0 ? 'Não sobra nada para gastar.' : `Dá para gastar ${formatarReais(linha.porDia ?? 0)} por dia.`,
  )
  return partes.join(' ')
}

function CartaoCategoria({ linha, cor, marca }: { linha: LinhaOrcamento; cor: string; marca: number }) {
  const usado = linha.gasto / linha.limite
  return (
    <Cartao sx={{ p: { xs: 2, sm: 2.25 }, display: 'grid', gap: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
        <Typography sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Box component="span" sx={{ width: 10, height: 10, flex: 'none', borderRadius: '3px', bgcolor: cor }} />
          <Box component="span" sx={{ overflowWrap: 'anywhere' }}>
            {linha.categoria}
          </Box>
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 700, color: COR_SITUACAO[linha.situacao] }}>
          {Math.round(usado * 100)}%
        </Typography>
      </Box>
      <Typography sx={{ fontVariantNumeric: 'tabular-nums' }}>
        <Box component="strong">{formatarReais(linha.gasto)}</Box>{' '}
        <Box component="span" sx={{ color: 'text.secondary' }}>
          de {formatarReais(linha.limite)}
        </Box>
      </Typography>
      <Barra usado={usado} marca={marca} cor={BARRA_SITUACAO[linha.situacao]} />
      <Typography variant="body2" sx={{ color: linha.restante < 0 ? 'error.main' : 'text.secondary', fontWeight: linha.restante < 0 ? 600 : 400 }}>
        {detalheDaCategoria(linha)}
      </Typography>
    </Cartao>
  )
}

function GraficoDoMes({ orcamento }: { orcamento: Orcamento }) {
  const { acumulado, limite, diaDeHoje, projecao } = orcamento
  const dias = acumulado.map((_, i) => i + 1)
  const ultimo = dias.length
  const formatar = (centavos: number | null) => (centavos === null ? '—' : formatarReais(centavos))
  const series = [
    {
      id: 'real',
      label: 'Gasto real',
      color: CORES.gastos,
      showMark: false,
      data: dias.map((dia) => (dia <= diaDeHoje ? acumulado[dia - 1]! : null)),
      valueFormatter: formatar,
    },
    {
      id: 'ideal',
      label: 'Ritmo do limite',
      color: '#8a8f98',
      showMark: false,
      data: dias.map((dia) => Math.round((limite * dia) / ultimo)),
      valueFormatter: formatar,
    },
  ]
  if (projecao !== null && diaDeHoje < ultimo) {
    const base = acumulado[diaDeHoje - 1] ?? 0
    series.push({
      id: 'projecao',
      label: 'Projeção',
      color: CORES.gastos,
      showMark: false,
      data: dias.map((dia) =>
        dia < diaDeHoje ? null : Math.round(base + ((projecao - base) * (dia - diaDeHoje)) / (ultimo - diaDeHoje)),
      ),
      valueFormatter: formatar,
    })
  }

  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="body2" color="textSecondary" sx={{ fontWeight: 600 }}>
        Gasto acumulado no mês
      </Typography>
      <LineChart
        height={210}
        grid={{ horizontal: true }}
        margin={{ top: 16, right: 8, bottom: 0, left: 0 }}
        slotProps={{ legend: { position: { vertical: 'top', horizontal: 'end' } } }}
        xAxis={[
          {
            data: dias,
            scaleType: 'point',
            valueFormatter: (dia: number, contexto) => (contexto.location === 'tick' ? String(dia) : `Dia ${dia}`),
            tickInterval: (dia: number) => dia === 1 || dia % 5 === 0,
          },
        ]}
        yAxis={[{ width: 52, valueFormatter: (centavos: number) => compacto.format(centavos / 100) }]}
        series={series}
        sx={{
          '& path[data-series="ideal"]': { strokeDasharray: '5 4' },
          '& path[data-series="projecao"]': { strokeDasharray: '2 4' },
        }}
      />
    </Box>
  )
}

/** Quanto ainda dá para gastar em cada categoria, e como o mês deve fechar. */
export default function OrcamentoTela({ livro, mes, hoje, aoEditarLimites }: Props) {
  const orcamento = orcamentoDoMes(livro, mes, hoje)

  if (!orcamento) {
    return (
      <Cartao>
        <Typography variant="h2" sx={{ mb: 0.5 }}>
          Monte seu orçamento
        </Typography>
        <Typography color="textSecondary" sx={{ mb: 1.5 }}>
          Defina quanto quer gastar no máximo por mês em cada categoria. Aqui você acompanha quanto ainda dá para gastar
          por dia e como o mês deve fechar no ritmo atual.
        </Typography>
        <Button variant="contained" onClick={aoEditarLimites}>
          Definir limites
        </Button>
      </Cartao>
    )
  }

  const { limite, gasto, projecao, fracaoDoMes, diaDeHoje } = orcamento
  const usado = gasto / limite
  const sugestoes = sugestoesDeLimite(livro, mes)
  const anteriores = mesesAnterioresDoOrcamento(livro, mes)
  const diasNoMes = orcamento.acumulado.length
  const variaveisRestantes = orcamento.linhas.reduce((soma, l) => soma + Math.max(0, l.limite - l.gasto - l.aCair), 0)
  const porDiaTotal = projecao !== null ? Math.floor(variaveisRestantes / (diasNoMes - diaDeHoje + 1)) : null
  const situacaoTotal: SituacaoLimite = gasto > limite ? 'passou' : projecao !== null && projecao > limite ? 'perto' : 'ok'

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
      <Cartao sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' }, alignItems: 'center' }}>
        <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 1 }}>
            <Box>
              <Typography color="textSecondary">{projecao !== null ? 'Gasto até hoje' : 'Gasto no mês'}</Typography>
              <Typography sx={{ fontSize: '2rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.3 }}>
                {formatarReais(gasto)}
              </Typography>
            </Box>
            <Box>
              <Typography color="textSecondary">Orçamento do mês</Typography>
              <Typography sx={{ fontSize: '2rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.3, color: 'text.secondary' }}>
                {formatarReais(limite)}
              </Typography>
            </Box>
          </Box>
          <Barra usado={usado} marca={projecao !== null ? fracaoDoMes : 0} cor={BARRA_SITUACAO[situacaoTotal]} altura={14} />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1 }}>
            <Typography variant="body2" color="textSecondary">
              {Math.round(usado * 100)}% do orçamento usado
            </Typography>
            {projecao !== null && (
              <Typography variant="body2" color="textSecondary">
                Marca: dia {diaDeHoje} de {diasNoMes} ({Math.round(fracaoDoMes * 100)}% do mês)
              </Typography>
            )}
          </Box>
          {projecao !== null ? (
            <Alert severity={projecao > limite ? 'warning' : 'success'} icon={false}>
              No ritmo atual você fecha o mês em <strong>{formatarReais(projecao)}</strong>,{' '}
              {projecao > limite
                ? `${formatarReais(projecao - limite)} acima do orçamento. Para ficar dentro, os gastos variáveis precisam ficar em ${formatarReais(porDiaTotal ?? 0)} por dia até o fim do mês.`
                : `${formatarReais(limite - projecao)} abaixo do orçamento.`}
            </Alert>
          ) : (
            <Alert severity={gasto > limite ? 'warning' : 'success'} icon={false}>
              {nomeDoMes(mes)} fechou {formatarReais(Math.abs(limite - gasto))} {gasto > limite ? 'acima' : 'abaixo'} do orçamento.
            </Alert>
          )}
        </Box>
        <GraficoDoMes orcamento={orcamento} />
      </Cartao>

      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          alignItems: 'start',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2.6fr) minmax(280px, 1fr)' },
        }}
      >
        <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
            <Typography variant="h2">Por categoria</Typography>
            <Button size="small" onClick={aoEditarLimites}>
              Editar limites
            </Button>
          </Box>
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
            {orcamento.linhas.map((linha) => (
              <CartaoCategoria
                key={linha.categoria}
                linha={linha}
                cor={corDaCategoria(livro, 'gasto', linha.categoria)}
                marca={projecao !== null ? fracaoDoMes : 0}
              />
            ))}
          </Box>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
          {sugestoes.length > 0 && (
            <Cartao>
              <Typography variant="h2" sx={{ mb: 0.5 }}>
                Sugestões de limite
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                Pela média dos últimos meses
              </Typography>
              {sugestoes.map((s) => (
                <Box key={s.categoria} sx={{ borderTop: 1, borderColor: 'divider', py: 1.5 }}>
                  <Typography sx={{ fontWeight: 600 }}>{s.categoria}</Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
                    {s.motivo === 'subir'
                      ? `Passou do limite de ${formatarReais(s.atual)} em ${s.vezes} dos últimos ${s.meses} meses.`
                      : `Usou menos de 60% do limite de ${formatarReais(s.atual)} nos últimos ${s.meses} meses.`}
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    sx={{ mt: 1 }}
                    onClick={() => definirLimites({ ...livro.limites, [s.categoria]: s.sugerido })}
                  >
                    {s.motivo === 'subir' ? 'Subir' : 'Baixar'} para {formatarReais(s.sugerido)}
                  </Button>
                </Box>
              ))}
            </Cartao>
          )}
          {anteriores.length > 0 && (
            <Cartao>
              <Typography variant="h2" sx={{ mb: 0.5 }}>
                Meses anteriores
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                Com os limites de hoje
              </Typography>
              <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {anteriores.map((m) => {
                  const acima = m.gasto > m.limite
                  return (
                    <Box component="li" key={m.mes} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, py: 0.75 }}>
                      <Typography>{nomeDoMes(m.mes)}</Typography>
                      <Typography sx={{ fontWeight: 600, color: acima ? 'error.main' : 'success.main' }}>
                        {formatarReais(Math.abs(m.gasto - m.limite))} {acima ? 'acima' : 'abaixo'}
                      </Typography>
                    </Box>
                  )
                })}
              </Box>
            </Cartao>
          )}
        </Box>
      </Box>
    </Box>
  )
}
