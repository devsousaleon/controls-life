import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import type { LancamentoFixo } from '../../../dominio/tipos'
import { encerrarFixo } from '../../../funcionalidades/acoes'
import { NOMES_TIPO } from '../../../funcionalidades/textos'
import { useReais } from '../../../funcionalidades/useReais'
import { FixoDialog } from '../../componentes/FixoDialog'

/** O que se repete todo mês, com a opção de editar ou parar. */
export function LancamentosFixos({ fixos, hoje }: { fixos: LancamentoFixo[]; hoje: string }) {
  const reais = useReais()
  const [editando, setEditando] = useState<LancamentoFixo | null>(null)

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Todo mês
      </Typography>
      {fixos.toSorted((a, b) => a.dia - b.dia).map((fixo) => (
        <Box
          key={fixo.id}
          sx={{ display: 'flex', alignItems: 'center', gap: 0.5, py: 1, borderTop: 1, borderColor: 'divider' }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ overflowWrap: 'anywhere' }}>{fixo.nome}</Typography>
            <Typography variant="body2" color="textSecondary">
              {NOMES_TIPO[fixo.tipo]} de {reais(fixo.valor)}, dia {fixo.dia}
            </Typography>
          </Box>
          <Button aria-label={`Editar ${fixo.nome}`} onClick={() => setEditando(fixo)}>
            Editar
          </Button>
          <Button aria-label={`Encerrar ${fixo.nome}`} onClick={() => encerrarFixo(fixo.id)}>
            Encerrar
          </Button>
        </Box>
      ))}
      {editando && <FixoDialog fixo={editando} hoje={hoje} aoFechar={() => setEditando(null)} />}
    </Cartao>
  )
}
