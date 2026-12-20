import { useState } from 'react'
import {
  Box,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { Indicador } from '../../../../../compartilhado/design/Indicador'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { mediaDosMesesAnteriores, variacaoPercentual } from '../../../dominio/analise'
import { formatarReais } from '../../../dominio/dinheiro'
import { dataNoMes } from '../../../dominio/livro'
import { aindaVaoCair, recorrenciasDoMes, type Recorrencia } from '../../../dominio/recorrencias'
import type { Livro } from '../../../dominio/tipos'
import { CORES } from '../../cores'

interface Props {
  livro: Livro
  mes: string
  hoje: string
}

const mesCurto = (mes: string) => dataDaChave(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
const nomeDoMes = (mes: string) => dataDaChave(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'long' })

/** Linha pequena com os valores dos últimos meses; meses sem cobrança ficam em branco. */
function Tendencia({ valores }: { valores: (number | null)[] }) {
  const presentes = valores.filter((v): v is number => v !== null)
  const menor = Math.min(...presentes)
  const maior = Math.max(...presentes)
  const largura = 96
  const altura = 24
  const passo = largura / (valores.length - 1)
  const y = (v: number) => (maior === menor ? altura / 2 : altura - 4 - ((v - menor) / (maior - menor)) * (altura - 8))
  // Um traço para cada sequência de meses seguidos com cobrança.
  const trechos: string[] = []
  let atual: string[] = []
  valores.forEach((v, i) => {
    if (v === null) {
      if (atual.length) trechos.push(atual.join(' '))
      atual = []
    } else atual.push(`${(i * passo).toFixed(1)},${y(v).toFixed(1)}`)
  })
  if (atual.length) trechos.push(atual.join(' '))

  return (
    <svg width={largura} height={altura} viewBox={`-2 0 ${largura + 4} ${altura}`} aria-hidden="true">
      {trechos.map((pontos) =>
        pontos.includes(' ') ? (
          <polyline key={pontos} points={pontos} fill="none" stroke={CORES.gastos} strokeWidth={2} strokeLinejoin="round" />
        ) : (
          <circle key={pontos} cx={pontos.split(',')[0]} cy={pontos.split(',')[1]} r={2.5} fill={CORES.gastos} />
        ),
      )}
    </svg>
  )
}

function Situacao({ recorrencia }: { recorrencia: Recorrencia }) {
  return recorrencia.origem === 'fixo' ? (
    <Chip size="small" label="Todo mês" color="primary" variant="outlined" />
  ) : (
    <Chip size="small" label="Detectada" variant="outlined" />
  )
}

function Aviso({ titulo, texto, forte }: { titulo: string; texto: string; forte?: boolean }) {
  return (
    <Box sx={{ borderRadius: 2, px: 1.75, py: 1.5, bgcolor: forte ? 'rgba(217, 112, 63, 0.12)' : 'action.hover' }}>
      <Typography sx={{ fontWeight: 600, color: forte ? 'error.main' : 'text.primary' }}>{titulo}</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
        {texto}
      </Typography>
    </Box>
  )
}

/** Tudo o que se repete todo mês: fixos e contas encontradas nos lançamentos. */
export function RecorrenciasTela({ livro, mes, hoje }: Props) {
  const [filtro, setFiltro] = useState<'todas' | 'detectadas'>('todas')
  const { recorrencias, paradas, porMes } = recorrenciasDoMes(livro, mes)
  const noMesAtual = hoje.startsWith(`${mes}-`)
  const pendentes = noMesAtual ? aindaVaoCair(recorrencias) : []
  const aumentos = recorrencias.filter((r) => r.aumento)
  const fixas = recorrencias.filter((r) => r.origem === 'fixo').length
  const media = mediaDosMesesAnteriores(livro.lancamentos, mes)
  const visiveis = filtro === 'todas' ? recorrencias : recorrencias.filter((r) => r.origem === 'detectada')
  const aMaisPorMes = aumentos.reduce((soma, r) => soma + r.aumento!.para - r.aumento!.de, 0)

  if (recorrencias.length === 0 && paradas.length === 0) {
    return (
      <Cartao>
        <Typography variant="h2" sx={{ mb: 0.5 }}>
          Nada se repete ainda
        </Typography>
        <Typography color="textSecondary">
          Aqui aparecem os lançamentos marcados como "Todo mês" e as contas que caem uma vez por mês, com valor
          parecido, por 3 meses seguidos, como assinaturas importadas do banco.
        </Typography>
      </Cartao>
    )
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
        <Indicador
          nome="Custo recorrente por mês"
          valor={formatarReais(porMes)}
          detalhe={
            media && media.gastos > 0
              ? `${Math.round((porMes / media.gastos) * 100)}% do seu gasto médio por mês`
              : 'Soma do valor mais recente de cada uma'
          }
        />
        <Indicador nome="Em um ano" valor={formatarReais(porMes * 12)} detalhe="Se nada mudar nos próximos 12 meses" />
        <Indicador
          nome="Contas que se repetem"
          valor={String(recorrencias.length)}
          detalhe={`${fixas} marcadas como "Todo mês", ${recorrencias.length - fixas} encontradas nos lançamentos`}
        />
        <Indicador
          nome="Ficaram mais caras"
          valor={String(aumentos.length)}
          detalhe={aumentos.length ? `${formatarReais(aMaisPorMes)} a mais por mês` : 'Nenhum aumento nos últimos 6 meses'}
        />
      </Box>

      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          alignItems: 'start',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2.6fr) minmax(280px, 1fr)' },
        }}
      >
        <Cartao sx={{ p: 0, overflow: 'hidden' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, px: 3, pt: 2.5, pb: 1.5 }}>
            <Typography variant="h2">Tudo o que se repete</Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              color="primary"
              value={filtro}
              aria-label="Mostrar"
              onChange={(_, novo: typeof filtro | null) => novo && setFiltro(novo)}
            >
              <ToggleButton value="todas" sx={{ px: 1.5 }}>
                Todas
              </ToggleButton>
              <ToggleButton value="detectadas" sx={{ px: 1.5 }}>
                Só detectadas
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 720, '& td, & th': { py: 1.25 } }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ pl: 3 }}>Nome</TableCell>
                  <TableCell>Cai dia</TableCell>
                  <TableCell align="right">Por mês</TableCell>
                  <TableCell align="right">Por ano</TableCell>
                  <TableCell>Últimos 6 meses</TableCell>
                  <TableCell sx={{ pr: 3 }}>Situação</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visiveis.map((r) => (
                  <TableRow key={r.chave}>
                    <TableCell component="th" scope="row" sx={{ pl: 3 }}>
                      <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{r.nome}</Typography>
                      <Typography variant="body2" color="textSecondary">
                        {r.categoria}
                      </Typography>
                    </TableCell>
                    <TableCell>{r.dia}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {formatarReais(r.valor)}
                      {r.aumento && (
                        <Typography variant="body2" sx={{ color: 'error.main', fontWeight: 600 }}>
                          +{variacaoPercentual(r.aumento.para, r.aumento.de)}% desde {mesCurto(r.aumento.desde)}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: 'text.secondary' }}>
                      {formatarReais(r.valor * 12)}
                    </TableCell>
                    <TableCell>
                      <Tendencia valores={r.historico} />
                    </TableCell>
                    <TableCell sx={{ pr: 3 }}>
                      <Situacao recorrencia={r} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow sx={{ '& td, & th': { fontWeight: 700, color: 'text.primary', fontSize: '0.875rem' } }}>
                  <TableCell component="th" scope="row" sx={{ pl: 3 }}>
                    Total
                  </TableCell>
                  <TableCell />
                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {formatarReais(visiveis.reduce((soma, r) => soma + r.valor, 0))}
                  </TableCell>
                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {formatarReais(visiveis.reduce((soma, r) => soma + r.valor, 0) * 12)}
                  </TableCell>
                  <TableCell />
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          </TableContainer>
        </Cartao>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
          {noMesAtual && (
            <Cartao>
              <Typography variant="h2" sx={{ mb: 0.5 }}>
                Ainda vão cair este mês
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>
                {pendentes.length
                  ? `${formatarReais(pendentes.reduce((soma, r) => soma + r.valor, 0))} até o fim de ${nomeDoMes(mes)}`
                  : 'Tudo o que se repete já caiu neste mês.'}
              </Typography>
              <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.5 }}>
                {pendentes.map((r) => {
                  const data = dataNoMes(mes, r.dia)
                  const atrasada = data < hoje
                  return (
                    <Box component="li" key={r.chave} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box
                        sx={{
                          width: 44,
                          flex: 'none',
                          textAlign: 'center',
                          borderRadius: 2,
                          py: 0.5,
                          bgcolor: data === hoje ? 'primary.main' : 'action.hover',
                          color: data === hoje ? 'primary.contrastText' : 'text.primary',
                        }}
                      >
                        <Typography sx={{ fontWeight: 700, lineHeight: 1.1 }}>{Number(data.slice(8))}</Typography>
                        <Typography variant="caption" sx={{ color: 'inherit', opacity: 0.8 }}>
                          {data === hoje ? 'hoje' : dataDaChave(data).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}
                        </Typography>
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{r.nome}</Typography>
                        {atrasada && (
                          <Typography variant="body2" color="textSecondary">
                            Costuma cair até este dia
                          </Typography>
                        )}
                      </Box>
                      <Typography sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{formatarReais(r.valor)}</Typography>
                    </Box>
                  )
                })}
              </Box>
            </Cartao>
          )}

          {(aumentos.length > 0 || paradas.length > 0) && (
            <Cartao>
              <Typography variant="h2" sx={{ mb: 1.5 }}>
                Vale olhar
              </Typography>
              <Box sx={{ display: 'grid', gap: 1.25 }}>
                {aumentos.map((r) => (
                  <Aviso
                    key={r.chave}
                    forte
                    titulo={`${r.nome} ficou mais caro`}
                    texto={`Passou de ${formatarReais(r.aumento!.de)} para ${formatarReais(r.aumento!.para)} em ${nomeDoMes(r.aumento!.desde)}. Isso dá ${formatarReais((r.aumento!.para - r.aumento!.de) * 12)} a mais por ano.`}
                  />
                ))}
                {paradas.map((p) => (
                  <Aviso
                    key={p.chave}
                    titulo={`${p.nome} parou de cobrar?`}
                    texto={`${formatarReais(p.valor)} todo mês até ${nomeDoMes(p.ultimaCobranca.slice(0, 7))}, e nada desde então.`}
                  />
                ))}
              </Box>
            </Cartao>
          )}
        </Box>
      </Box>
    </Box>
  )
}
