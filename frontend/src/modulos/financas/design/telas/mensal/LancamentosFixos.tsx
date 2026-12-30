import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { useReais } from '../../../funcionalidades/useReais'
import type { LancamentoFixo } from '../../../dominio/tipos'
import { encerrarFixo } from '../../../funcionalidades/acoes'
import { NOMES_TIPO } from '../../../funcionalidades/textos'

/** O que se repete todo mês, com a opção de parar. */
export function LancamentosFixos({ fixos }: { fixos: LancamentoFixo[] }) {
  const reais = useReais()
  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Todo mês
      </Typography>
      {fixos.toSorted((a, b) => a.dia - b.dia).map((fixo) => (
        <Box
          key={fixo.id}
          sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 1, borderTop: 1, borderColor: 'divider' }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ overflowWrap: 'anywhere' }}>{fixo.nome}</Typography>
            <Typography variant="body2" color="textSecondary">
              {NOMES_TIPO[fixo.tipo]} de {reais(fixo.valor)}, dia {fixo.dia}
              {fixo.pagamento === 'cartao' && ', no cartão'}
            </Typography>
          </Box>
          <Button aria-label={`Encerrar ${fixo.nome}`} onClick={() => encerrarFixo(fixo.id)}>
            Encerrar
          </Button>
        </Box>
      ))}
    </Cartao>
  )
}
