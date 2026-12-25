import { Box, Button } from '@mui/material'
import { IconeCategorias, IconeImportar, IconeNovo } from '../../../../compartilhado/design/icones'
import { EFEITO_BOTAO } from '../efeitos'

interface Props {
  aoCriar: () => void
  aoImportar: () => void
  aoAbrirCategorias: () => void
}

/** O que dá para fazer em Finanças, separado dos filtros de período. */
export function GrupoAcoes({ aoCriar, aoImportar, aoAbrirCategorias }: Props) {
  return (
    <Box
      role="group"
      aria-label="Ações"
      sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, p: 1, borderRadius: '16px', bgcolor: 'background.paper' }}
    >
      <Button
        variant="contained"
        startIcon={<IconeNovo className="icone" />}
        onClick={aoCriar}
        sx={{ ...EFEITO_BOTAO, '&:hover .icone': { transform: 'rotate(90deg)' } }}
      >
        Novo lançamento
      </Button>
      <Button
        variant="outlined"
        startIcon={<IconeImportar className="icone" />}
        onClick={aoImportar}
        sx={{ ...EFEITO_BOTAO, '&:hover .icone': { transform: 'translateY(2px) scale(1.1)' } }}
      >
        Importar do banco
      </Button>
      <Button
        variant="outlined"
        startIcon={<IconeCategorias className="icone" />}
        onClick={aoAbrirCategorias}
        sx={{ ...EFEITO_BOTAO, '&:hover .icone': { transform: 'rotate(-14deg) scale(1.1)' } }}
      >
        Categorias
      </Button>
    </Box>
  )
}
