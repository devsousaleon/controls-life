import { Box, Button, Chip } from '@mui/material'
import type { Categoria } from '../../dominio/tipos'
import { MarcaCategoria } from './MarcaCategoria'

interface Props {
  categorias: Categoria[]
  /** Null mostra todas. */
  escolhida: string | null
  aoEscolher: (id: string | null) => void
  aoEditar: () => void
}

/** Mostra só as tarefas de uma categoria, em qualquer visualização. */
export function FiltroCategorias({ categorias, escolhida, aoEscolher, aoEditar }: Props) {
  const opcao = (id: string | null, nome: string, categoria?: Categoria) => (
    <Chip
      key={id ?? 'todas'}
      label={
        <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {categoria && <MarcaCategoria categoria={categoria} />}
          {nome}
        </Box>
      }
      aria-pressed={escolhida === id}
      variant="outlined"
      onClick={() => aoEscolher(id)}
      sx={{
        // Fica direto sobre o fundo animado.
        '&&': { bgcolor: 'background.paper' },
        borderColor: escolhida === id ? 'primary.main' : 'divider',
        color: escolhida === id ? 'primary.main' : 'text.primary',
        fontWeight: escolhida === id ? 600 : 400,
      }}
    />
  )

  return (
    <Box role="group" aria-label="Filtrar por categoria" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
      {opcao(null, 'Todas')}
      {categorias.map((categoria) => opcao(categoria.id, categoria.nome, categoria))}
      <Button size="small" onClick={aoEditar} sx={{ bgcolor: 'background.paper' }}>
        Editar categorias
      </Button>
    </Box>
  )
}
