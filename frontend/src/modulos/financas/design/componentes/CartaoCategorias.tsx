import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../compartilhado/design/Cartao'
import type { CategoriaComMedia } from '../../dominio/analise'
import { formatarReais } from '../../dominio/dinheiro'
import { CORES } from '../cores'
import { BarrasHorizontais, type Barra } from './BarrasHorizontais'

interface Props {
  categorias: (Omit<CategoriaComMedia, 'media'> & { media?: number | null; cor?: string })[]
  /** Quando informado, clicar numa categoria filtra os lançamentos. */
  aoEscolher?: (categoria: string | null) => void
  selecionada?: string | null
}

/** Diferença para a média: gastar menos aparece em verde, mais em vermelho. */
function detalhe(valor: number, media: number | null | undefined): Barra['detalhe'] {
  if (media === null || media === undefined) return undefined
  if (media === 0) return { texto: 'Novo neste mês', cor: 'text.secondary' }
  const diferenca = valor - media
  if (Math.abs(diferenca) < 1000) return { texto: 'Na média', cor: 'text.secondary' }
  return {
    texto: `${diferenca > 0 ? '+' : '−'}${formatarReais(Math.abs(diferenca))} da média`,
    cor: diferenca > 0 ? 'error.main' : 'success.main',
  }
}

export function CartaoCategorias({ categorias, aoEscolher, selecionada = null }: Props) {
  const comMedia = categorias.some((c) => c.media !== undefined && c.media !== null)

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: comMedia || aoEscolher ? 0.5 : 2 }}>
        Com o que gastei
      </Typography>
      {(comMedia || aoEscolher) && (
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          {[comMedia && 'Comparado com a média dos 3 meses anteriores', aoEscolher && 'Clique para ver os lançamentos']
            .filter(Boolean)
            .join('. ')}
          .
        </Typography>
      )}
      {categorias.length > 0 ? (
        <Box>
          <BarrasHorizontais
            barras={categorias.map((c) => ({ nome: c.nome, valor: c.valor, cor: c.cor ?? CORES.gastos, detalhe: detalhe(c.valor, c.media) }))}
            selecionada={selecionada}
            aoEscolher={aoEscolher && ((nome) => aoEscolher(nome === selecionada ? null : nome))}
          />
        </Box>
      ) : (
        <Typography color="textSecondary">Nenhum gasto registrado neste período.</Typography>
      )}
    </Cartao>
  )
}
