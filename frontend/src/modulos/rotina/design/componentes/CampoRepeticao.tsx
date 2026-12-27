import { Box, Button, FormHelperText, MenuItem, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { DIAS_SEMANA } from '../../funcionalidades/textos'
import type { ErrosTarefa, FormaDeRepetir, FormularioTarefa } from '../../validacao/validarTarefa'

const FORMAS: { id: FormaDeRepetir; nome: string }[] = [
  { id: 'nunca', nome: 'Não repetir' },
  { id: 'semanal', nome: 'Dias da semana' },
  { id: 'mensal', nome: 'Todo mês' },
  { id: 'intervalo', nome: 'A cada alguns dias' },
]

const ATALHOS = [
  { nome: 'Todos os dias', dias: [0, 1, 2, 3, 4, 5, 6] },
  { nome: 'Dias úteis', dias: [1, 2, 3, 4, 5] },
]

interface Props {
  form: FormularioTarefa
  erros: ErrosTarefa
  aoMudar: (mudanca: Partial<FormularioTarefa>) => void
}

/** Se e como a tarefa se repete, e até quando. */
export function CampoRepeticao({ form, erros, aoMudar }: Props) {
  const { repetir } = form
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <TextField
        select
        label="Repetir"
        value={repetir}
        onChange={(e) => aoMudar({ repetir: e.target.value as FormaDeRepetir })}
      >
        {FORMAS.map(({ id, nome }) => (
          <MenuItem key={id} value={id}>
            {nome}
          </MenuItem>
        ))}
      </TextField>
      {repetir === 'semanal' && (
        <Box>
          <ToggleButtonGroup
            fullWidth
            size="small"
            color="primary"
            aria-label="Dias em que se repete"
            value={form.diasSemana}
            onChange={(_, diasSemana: number[]) => aoMudar({ diasSemana })}
          >
            {DIAS_SEMANA.map(({ dia, curto, nome }) => (
              <ToggleButton key={dia} value={dia} aria-label={nome} sx={{ px: 0 }}>
                {curto}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          {erros.repetir && <FormHelperText error>{erros.repetir}</FormHelperText>}
          <Box sx={{ mt: 0.5, ml: -0.5 }}>
            {ATALHOS.map(({ nome, dias }) => (
              <Button key={nome} size="small" onClick={() => aoMudar({ diasSemana: dias })}>
                {nome}
              </Button>
            ))}
          </Box>
        </Box>
      )}
      {repetir === 'mensal' && (
        <TextField
          label="Dia do mês"
          value={form.diaDoMes}
          error={Boolean(erros.repetir)}
          helperText={erros.repetir ?? 'Em meses mais curtos, vale o último dia.'}
          onChange={(e) => aoMudar({ diaDoMes: e.target.value })}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
      )}
      {repetir === 'intervalo' && (
        <TextField
          label="Intervalo em dias"
          value={form.intervalo}
          error={Boolean(erros.repetir)}
          helperText={erros.repetir ?? 'Com 2, acontece dia sim, dia não.'}
          onChange={(e) => aoMudar({ intervalo: e.target.value })}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
      )}
      {repetir !== 'nunca' && (
        <TextField
          type="date"
          label="Último dia (opcional)"
          value={form.ultimoDia}
          error={Boolean(erros.ultimoDia)}
          helperText={erros.ultimoDia}
          onChange={(e) => aoMudar({ ultimoDia: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      )}
    </Box>
  )
}
