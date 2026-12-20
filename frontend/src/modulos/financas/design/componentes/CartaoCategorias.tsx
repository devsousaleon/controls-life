import { Typography } from '@mui/material'
import { Cartao } from '../../../../compartilhado/design/Cartao'
import { gastosPorCategoria } from '../../dominio/resumo'
import type { Lancamento } from '../../dominio/tipos'
import { CORES } from '../cores'
import { BarrasHorizontais } from './BarrasHorizontais'

export function CartaoCategorias({ lancamentos }: { lancamentos: Lancamento[] }) {
  const categorias = gastosPorCategoria(lancamentos)

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 2 }}>
        Com o que gastei
      </Typography>
      {categorias.length > 0 ? (
        <BarrasHorizontais barras={categorias.map((c) => ({ ...c, cor: CORES.gastos }))} />
      ) : (
        <Typography color="textSecondary">Nenhum gasto registrado neste período.</Typography>
      )}
    </Cartao>
  )
}
