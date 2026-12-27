import { Box } from '@mui/material'
import type { Categoria } from '../../dominio/tipos'
import { CORES } from '../../funcionalidades/textos'

/** Bolinha com a cor da categoria. O nome vai junto para quem usa leitor de tela. */
export function MarcaCategoria({ categoria }: { categoria: Pick<Categoria, 'nome' | 'cor'> }) {
  return (
    <Box
      component="span"
      role="img"
      aria-label={`Categoria ${categoria.nome}`}
      title={categoria.nome}
      sx={{ flex: 'none', width: 10, height: 10, borderRadius: '50%', bgcolor: CORES[categoria.cor].valor }}
    />
  )
}
