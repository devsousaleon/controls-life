import { Box, Button, MenuItem, TextField, Typography } from '@mui/material'
import { categoriasDe } from '../../../dominio/categorias'
import type { Lancamento } from '../../../dominio/tipos'
import { recategorizar } from '../../../funcionalidades/acoes'
import { useFinancas } from '../../../funcionalidades/useFinancas'

interface Props {
  selecionados: Lancamento[]
  /** Quantos podem ser selecionados com os filtros atuais. */
  total: number
  aoSelecionarTodos: () => void
  aoConcluir: () => void
}

/** Troca a categoria dos lançamentos selecionados. */
export function BarraSelecao({ selecionados, total, aoSelecionarTodos, aoConcluir }: Props) {
  const livro = useFinancas()
  const tipo = selecionados[0]?.tipo
  const mesmoTipo = tipo !== undefined && selecionados.every((l) => l.tipo === tipo)

  return (
    <Box sx={{ display: 'grid', gap: 1.5, p: 1.5, mb: 1.5, borderRadius: 1, bgcolor: 'action.hover' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <Typography aria-live="polite" sx={{ mr: 'auto' }}>
          {selecionados.length === 1 ? '1 selecionado' : `${selecionados.length} selecionados`}
        </Typography>
        <Button size="small" onClick={aoSelecionarTodos}>
          Selecionar todos ({total})
        </Button>
        <Button size="small" onClick={aoConcluir}>
          Concluir
        </Button>
      </Box>
      <TextField
        select
        size="small"
        label="Trocar categoria para"
        value=""
        disabled={!mesmoTipo}
        helperText={
          selecionados.length > 0 && !mesmoTipo ? 'Selecione só lançamentos do mesmo tipo.' : undefined
        }
        onChange={(e) => {
          if (!tipo) return
          if (recategorizar(new Set(selecionados.map((l) => l.id)), tipo, e.target.value)) aoConcluir()
        }}
      >
        {(tipo ? categoriasDe(livro, tipo) : []).map((c) => (
          <MenuItem key={c} value={c}>
            {c}
          </MenuItem>
        ))}
      </TextField>
    </Box>
  )
}
