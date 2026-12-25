import { Typography } from '@mui/material'
import { Cartao } from '../../../../compartilhado/design/Cartao'
import { gastosPorCategoria } from '../../dominio/resumo'
import type { Lancamento } from '../../dominio/tipos'
import { CORES } from '../cores'
import { BarrasHorizontais } from './BarrasHorizontais'

interface Props {
  lancamentos: Lancamento[]
  escolhida: string | null
  /** Clicar de novo na mesma categoria devolve null. */
  aoEscolher: (categoria: string | null) => void
}

export function CartaoCategorias({ lancamentos, escolhida, aoEscolher }: Props) {
  const categorias = gastosPorCategoria(lancamentos)

  return (
    <Cartao>
      <Typography variant="h2">Com o que gastei</Typography>
      {categorias.length > 0 ? (
        <>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>
            Clique em uma categoria para filtrar os lançamentos
          </Typography>
          <BarrasHorizontais
            barras={categorias.map((c) => ({
              ...c,
              cor: CORES.gastos,
              ativa: c.nome === escolhida,
              aoClicar: () => aoEscolher(c.nome === escolhida ? null : c.nome),
            }))}
          />
        </>
      ) : (
        <Typography color="textSecondary" sx={{ mt: 1.5 }}>Nenhum gasto registrado neste período.</Typography>
      )}
    </Cartao>
  )
}
