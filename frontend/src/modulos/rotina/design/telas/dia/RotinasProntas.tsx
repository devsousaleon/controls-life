import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { formatarHorario } from '../../../../../compartilhado/funcionalidades/tempo'
import { MODELOS } from '../../../dominio/modelos'
import { aplicarModelo } from '../../../funcionalidades/acoes'

/** Conjuntos de tarefas para começar uma rotina sem cadastrar uma a uma. */
export function RotinasProntas({ hoje }: { hoje: string }) {
  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Rotinas prontas
      </Typography>
      {MODELOS.map((modelo) => (
        <Box
          key={modelo.nome}
          sx={{ display: 'flex', gap: 2, alignItems: 'center', py: 1.5, borderTop: 1, borderColor: 'divider' }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography>
              {modelo.nome}, {modelo.periodo}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {modelo.tarefas.map((t) => `${formatarHorario(t.inicio)} ${t.nome}`).join(', ')}
            </Typography>
          </Box>
          <Button
            variant="outlined"
            aria-label={`Aplicar ${modelo.nome}`}
            onClick={() => aplicarModelo(modelo, hoje)}
          >
            Aplicar
          </Button>
        </Box>
      ))}
    </Cartao>
  )
}
