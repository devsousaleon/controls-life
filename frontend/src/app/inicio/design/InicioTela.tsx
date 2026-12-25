import { Box, Link, Typography } from '@mui/material'
import { Cartao } from '../../../compartilhado/design/Cartao'
import { PaginaModulo } from '../../../compartilhado/design/PaginaModulo'
import { dataDaChave, formatarData } from '../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { modulos } from '../../navegacao/modulos'

/** O que importa hoje em cada módulo. */
export function InicioTela() {
  const { dia } = useAgora()

  return (
    <PaginaModulo
      titulo={formatarData(dataDaChave(dia), { weekday: 'long', day: 'numeric', month: 'long' })}
      descricao="O que importa hoje"
    >
      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          alignItems: 'start',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' },
        }}
      >
        {modulos.map(({ id, nome, Resumo }) => (
          <Cartao key={id}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1.5 }}>
              <Typography variant="h2">{nome}</Typography>
              <Link href={`#/${id}`} aria-label={`Abrir ${nome}`} underline="hover">
                Abrir
              </Link>
            </Box>
            <Resumo />
          </Cartao>
        ))}
      </Box>
    </PaginaModulo>
  )
}
