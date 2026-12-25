import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import {
  dataDaChave,
  formatarData,
  formatarHorario,
} from '../../../../compartilhado/funcionalidades/tempo'
import type { Ocorrencia } from '../../dominio/agenda'
import type { Escopo } from '../../dominio/tipos'
import { criarTarefa, editarTarefa, excluirTarefa } from '../../funcionalidades/acoes'
import { DIAS_SEMANA } from '../../funcionalidades/textos'
import {
  validarTarefa,
  type ErrosTarefa,
  type FormularioTarefa,
} from '../../validacao/validarTarefa'

const ATALHOS = [
  { nome: 'Todos os dias', dias: [0, 1, 2, 3, 4, 5, 6] },
  { nome: 'Dias úteis', dias: [1, 2, 3, 4, 5] },
]

const texto = (minutos: number | null) => (minutos === null ? '' : formatarHorario(minutos))

/** Abre para criar em um dia ou para editar uma tarefa existente. */
export type AberturaTarefa = { data: string; ocorrencia?: Ocorrencia }

interface Props extends AberturaTarefa {
  aoFechar: () => void
}

export function TarefaDialog({ data, ocorrencia, aoFechar }: Props) {
  const tarefa = ocorrencia?.tarefa
  const repetia = tarefa !== undefined && tarefa.diasSemana.length > 0
  const [escopo, setEscopo] = useState<Escopo>('diante')
  const [erros, setErros] = useState<ErrosTarefa>({})
  const [form, setForm] = useState<FormularioTarefa>({
    nome: tarefa?.nome ?? '',
    data,
    inicio: texto(tarefa?.inicio ?? null),
    fim: texto(tarefa?.fim ?? null),
    diasSemana: tarefa?.diasSemana ?? [],
  })

  function mudar(mudanca: Partial<FormularioTarefa>) {
    setForm((atual) => ({ ...atual, ...mudanca }))
    setErros({})
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = validarTarefa(form)
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    const salvou = tarefa
      ? editarTarefa({ id: tarefa.id, data, escopo }, resultado.campos)
      : criarTarefa(resultado.campos)
    if (salvou) aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>{tarefa ? 'Editar tarefa' : 'Nova tarefa'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
          <TextField
            autoFocus
            label="O que você vai fazer?"
            sx={{ mt: 1 }}
            value={form.nome}
            error={Boolean(erros.nome)}
            helperText={erros.nome}
            onChange={(e) => mudar({ nome: e.target.value })}
          />
          {repetia ? (
            <Typography color="textSecondary">
              {formatarData(dataDaChave(data), { weekday: 'long', day: 'numeric', month: 'long' })}
            </Typography>
          ) : (
            <TextField
              type="date"
              label={form.diasSemana.length ? 'A partir de' : 'Dia'}
              value={form.data}
              error={Boolean(erros.data)}
              helperText={erros.data}
              onChange={(e) => mudar({ data: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          )}
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            {(['inicio', 'fim'] as const).map((campo) => (
              <TextField
                key={campo}
                type="time"
                label={campo === 'inicio' ? 'Início (opcional)' : 'Fim (opcional)'}
                value={form[campo]}
                error={Boolean(erros[campo])}
                helperText={erros[campo]}
                onChange={(e) => mudar({ [campo]: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            ))}
          </Box>
          {repetia && (
            <FormControl>
              <FormLabel id="escopo">Aplicar a mudança ou a exclusão</FormLabel>
              <RadioGroup
                aria-labelledby="escopo"
                value={escopo}
                onChange={(_, valor) => setEscopo(valor as Escopo)}
              >
                <FormControlLabel value="diante" control={<Radio />} label="Deste dia em diante" />
                <FormControlLabel value="dia" control={<Radio />} label="Só neste dia" />
              </RadioGroup>
            </FormControl>
          )}
          {!(repetia && escopo === 'dia') && (
            <Box>
              <Typography id="repetir" color="textSecondary" sx={{ mb: 1 }}>
                Repetir toda semana
              </Typography>
              <ToggleButtonGroup
                fullWidth
                size="small"
                color="primary"
                aria-labelledby="repetir"
                value={form.diasSemana}
                onChange={(_, diasSemana: number[]) => mudar({ diasSemana })}
              >
                {DIAS_SEMANA.map(({ dia, curto, nome }) => (
                  <ToggleButton key={dia} value={dia} aria-label={nome} sx={{ px: 0 }}>
                    {curto}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
              <Box sx={{ mt: 0.5, ml: -0.5 }}>
                {ATALHOS.map(({ nome, dias }) => (
                  <Button key={nome} size="small" onClick={() => mudar({ diasSemana: dias })}>
                    {nome}
                  </Button>
                ))}
                {form.diasSemana.length > 0 && (
                  <Button size="small" onClick={() => mudar({ diasSemana: [] })}>
                    Não repetir
                  </Button>
                )}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          {tarefa && (
            <Button
              color="error"
              sx={{ mr: 'auto' }}
              onClick={() => {
                if (excluirTarefa({ id: tarefa.id, data, escopo })) aoFechar()
              }}
            >
              Excluir
            </Button>
          )}
          <Button onClick={aoFechar}>Cancelar</Button>
          <Button type="submit" variant="contained">
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
