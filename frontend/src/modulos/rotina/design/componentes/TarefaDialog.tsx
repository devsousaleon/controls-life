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
  FormHelperText,
  FormLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import {
  dataDaChave,
  formatarData,
  formatarHorario,
  somarDias,
} from '../../../../compartilhado/funcionalidades/tempo'
import { repete, type Ocorrencia } from '../../dominio/agenda'
import type { Escopo } from '../../dominio/tipos'
import { criarTarefa, editarTarefa, excluirTarefa } from '../../funcionalidades/acoes'
import { useRotina } from '../../funcionalidades/useRotina'
import {
  validarTarefa,
  type ErrosTarefa,
  type FormularioTarefa,
} from '../../validacao/validarTarefa'
import { CampoRepeticao } from './CampoRepeticao'
import { CampoSubtarefas } from './CampoSubtarefas'
import { MarcaCategoria } from './MarcaCategoria'

const texto = (minutos: number | null) => (minutos === null ? '' : formatarHorario(minutos))

/** Abre para criar em um dia ou para editar uma tarefa existente. */
export type AberturaTarefa = { data: string; ocorrencia?: Ocorrencia; rotinaId?: string }

interface Props extends AberturaTarefa {
  aoFechar: () => void
}

function preencher({ data, ocorrencia, rotinaId }: AberturaTarefa): FormularioTarefa {
  const tarefa = ocorrencia?.tarefa
  const cadencia = tarefa?.cadencia ?? null
  return {
    nome: tarefa?.nome ?? '',
    data,
    inicio: texto(tarefa?.inicio ?? null),
    fim: texto(tarefa?.fim ?? null),
    repetir: cadencia?.tipo ?? (tarefa?.diasSemana.length ? 'semanal' : 'nunca'),
    diasSemana: tarefa?.diasSemana ?? [],
    diaDoMes: String(cadencia?.tipo === 'mensal' ? cadencia.dia : Number(data.slice(8))),
    intervalo: String(cadencia?.tipo === 'intervalo' ? cadencia.dias : 2),
    ultimoDia: tarefa?.ate ? somarDias(tarefa.ate, -1) : '',
    categoriaId: tarefa?.categoriaId ?? null,
    rotinaId: tarefa?.rotinaId ?? rotinaId ?? null,
    lembrar: tarefa?.lembrar ?? true,
    notas: tarefa?.notas ?? '',
    subtarefas: tarefa?.subtarefas ?? [],
  }
}

export function TarefaDialog({ aoFechar, ...abertura }: Props) {
  const { data, ocorrencia } = abertura
  const tarefa = ocorrencia?.tarefa
  const repetia = tarefa !== undefined && repete(tarefa)
  const dados = useRotina()
  const rotinas = dados.rotinas.filter((r) => !r.removida)
  const [escopo, setEscopo] = useState<Escopo>('diante')
  const [erros, setErros] = useState<ErrosTarefa>({})
  const [form, setForm] = useState(() => preencher(abertura))
  const soNesteDia = repetia && escopo === 'dia'

  function mudar(mudanca: Partial<FormularioTarefa>) {
    setForm((atual) => ({ ...atual, ...mudanca }))
    setErros({})
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    // Só neste dia, a repetição não aparece e não pode impedir de salvar.
    const resultado = validarTarefa(soNesteDia ? { ...form, repetir: 'nunca' } : form)
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    const salvou = tarefa
      ? editarTarefa({ id: tarefa.id, data, escopo }, resultado.campos)
      : criarTarefa(resultado.campos)
    if (salvou) aoFechar()
  }

  /** Uma categoria ou rotina removida aparece como nenhuma. */
  const valorDe = (id: string | null, opcoes: { id: string }[]) =>
    opcoes.some((o) => o.id === id) ? (id ?? '') : ''

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      {/* Sem caixa própria, para só o conteúdo rolar e os botões ficarem à vista. */}
      <form onSubmit={enviar} noValidate style={{ display: 'contents' }}>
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
              label={form.repetir === 'nunca' ? 'Dia' : 'A partir de'}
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
          {!soNesteDia && <CampoRepeticao form={form} erros={erros} aoMudar={mudar} />}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 2 }}>
            <TextField
              select
              label="Categoria"
              value={valorDe(form.categoriaId, dados.categorias)}
              onChange={(e) => mudar({ categoriaId: e.target.value || null })}
            >
              <MenuItem value="">Nenhuma</MenuItem>
              {dados.categorias.map((categoria) => (
                <MenuItem key={categoria.id} value={categoria.id}>
                  <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                    <MarcaCategoria categoria={categoria} />
                    {categoria.nome}
                  </Box>
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Rotina"
              value={valorDe(form.rotinaId, rotinas)}
              onChange={(e) => mudar({ rotinaId: e.target.value || null })}
            >
              <MenuItem value="">Nenhuma</MenuItem>
              {rotinas.map(({ id, nome }) => (
                <MenuItem key={id} value={id}>
                  {nome}
                </MenuItem>
              ))}
            </TextField>
          </Box>
          <CampoSubtarefas subtarefas={form.subtarefas} aoMudar={(subtarefas) => mudar({ subtarefas })} />
          <TextField
            multiline
            minRows={2}
            maxRows={6}
            label="Notas (opcional)"
            value={form.notas}
            error={Boolean(erros.notas)}
            helperText={erros.notas}
            onChange={(e) => mudar({ notas: e.target.value })}
          />
          <Box>
            <FormControlLabel
              label="Lembrar desta tarefa"
              control={
                <Switch checked={form.lembrar} onChange={(_, lembrar) => mudar({ lembrar })} />
              }
            />
            {form.lembrar && !form.inicio && (
              <FormHelperText>O lembrete precisa de um horário de início.</FormHelperText>
            )}
          </Box>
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
