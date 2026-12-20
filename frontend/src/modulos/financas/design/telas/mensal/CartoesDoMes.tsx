import type { ReactNode } from 'react'
import { Box, ButtonBase, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { maioresGastos, ondeMaisGastei, type Estabelecimento } from '../../../dominio/analise'
import { partesDosGastos } from '../../../dominio/planejamento'
import { formatarReais } from '../../../dominio/dinheiro'
import type { Lancamento } from '../../../dominio/tipos'
import { CORES } from '../../cores'

function Linha({ titulo, detalhe, valor }: { titulo: string; detalhe: string; valor: number }) {
  return (
    <>
      <Box component="span" sx={{ minWidth: 0, textAlign: 'left' }}>
        <Typography component="span" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
          {titulo}
        </Typography>
        <Typography component="span" variant="body2" color="textSecondary">
          {detalhe}
        </Typography>
      </Box>
      <Typography component="span" sx={{ flex: 'none', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {formatarReais(valor)}
      </Typography>
    </>
  )
}

function Lista({ children }: { children: ReactNode }) {
  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {children}
    </Box>
  )
}

const estiloLinha = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 2,
  width: '100%',
  py: 1,
  borderTop: 1,
  borderColor: 'divider',
} as const

/** Os cinco maiores gastos do período. Clicar abre o lançamento. */
export function MaioresGastos({ lancamentos, aoEditar }: { lancamentos: Lancamento[]; aoEditar: (l: Lancamento) => void }) {
  const maiores = maioresGastos(lancamentos)
  if (maiores.length === 0) return null
  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Maiores gastos
      </Typography>
      <Lista>
        {maiores.map((l) => (
          <Box component="li" key={l.id}>
            <ButtonBase
              onClick={() => aoEditar(l)}
              sx={{ ...estiloLinha, px: 0.5, borderRadius: 1, '&:hover, &:focus-visible': { bgcolor: 'action.hover' } }}
            >
              <Linha
                titulo={l.nome}
                detalhe={`${dataDaChave(l.data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}, ${l.categoria}`}
                valor={l.valor}
              />
            </ButtonBase>
          </Box>
        ))}
      </Lista>
    </Cartao>
  )
}

interface LugaresProps {
  lancamentos: Lancamento[]
  /** Lugar cujos lançamentos estão filtrados na lista, pela chave. */
  selecionado: string | null
  aoEscolher: (lugar: Estabelecimento) => void
}

/** Lugares onde mais se gastou, juntando as compras repetidas. Clicar mostra as compras. */
export function OndeMaisGastei({ lancamentos, selecionado, aoEscolher }: LugaresProps) {
  const lugares = ondeMaisGastei(lancamentos)
  if (lugares.length === 0) return null
  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 0.5 }}>
        Onde mais gastei
      </Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
        Clique para ver as compras.
      </Typography>
      <Lista>
        {lugares.map((lugar) => (
          <Box component="li" key={lugar.chave}>
            <ButtonBase
              aria-pressed={lugar.vezes > 1 ? selecionado === lugar.chave : undefined}
              onClick={() => aoEscolher(lugar)}
              sx={{
                ...estiloLinha,
                px: 0.5,
                borderRadius: 1,
                bgcolor: selecionado === lugar.chave ? 'action.selected' : 'transparent',
                '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
              }}
            >
              <Linha
                titulo={lugar.nome}
                detalhe={lugar.vezes === 1 ? '1 compra' : `${lugar.vezes} compras`}
                valor={lugar.valor}
              />
            </ButtonBase>
          </Box>
        ))}
      </Lista>
    </Cartao>
  )
}

/** Barra dividida entre o que é fixo, o que se repete e o que varia, com os valores abaixo. */
export function FixosEVariaveis({ todos, mes }: { todos: Lancamento[]; mes: string }) {
  const { fixos, repetidos, variaveis } = partesDosGastos(todos, mes)
  const total = fixos + repetidos + variaveis
  if (total === 0) return null
  const pct = (valor: number) => Math.round((valor / total) * 100)
  const partes = [
    { nome: 'Fixos', valor: fixos, opacidade: 1, ajuda: 'marcados para repetir todo mês' },
    { nome: 'Repetidos', valor: repetidos, opacidade: 0.7, ajuda: 'vieram todo mês com valor parecido, como assinaturas' },
    { nome: 'Variáveis', valor: variaveis, opacidade: 0.4, ajuda: 'onde dá para economizar' },
  ].filter((p) => p.valor > 0)

  return (
    <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
      <Typography color="textSecondary" sx={{ mb: 1 }}>
        Dos gastos
      </Typography>
      <Box
        role="img"
        aria-label={partes.map((p) => `${pct(p.valor)}% ${p.nome.toLowerCase()}`).join(', ')}
        sx={{ display: 'flex', height: 14, borderRadius: '4px', overflow: 'hidden', gap: '2px' }}
      >
        {partes.map((p) => (
          <Box key={p.nome} sx={{ width: `${(p.valor / total) * 100}%`, bgcolor: CORES.gastos, opacity: p.opacidade }} />
        ))}
      </Box>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 1, p: 0, display: 'grid', gap: 0.75 }}>
        {partes.map((p) => (
          <Box component="li" key={p.nome} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Box>
              <Typography variant="body2">
                <Box
                  component="span"
                  sx={{ display: 'inline-block', width: 10, height: 10, mr: 0.75, borderRadius: '3px', bgcolor: CORES.gastos, opacity: p.opacidade }}
                />
                {p.nome} ({pct(p.valor)}%)
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {p.ajuda}
              </Typography>
            </Box>
            <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{formatarReais(p.valor)}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  )
}
