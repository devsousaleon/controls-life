import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { CampoData } from '../../../../compartilhado/design/CampoData'
import { IconeLixeira } from '../../../../compartilhado/design/icones'
import { formatarDuracao, formatarHorario, somarDias } from '../../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../../compartilhado/funcionalidades/useAgora'
import { minutosTrabalhados } from '../../dominio/jornada'
import { ETAPAS, TIPOS_DE_DIA, type DiaDePonto, type Etapa } from '../../dominio/tipos'
import { salvarDia, salvarPeriodo } from '../../funcionalidades/acoes'
import { NOMES, NOMES_DOS_TIPOS } from '../../funcionalidades/textos'
import { usePonto } from '../../funcionalidades/usePonto'
import { validarDia, type ErrosDia, type FormularioDia } from '../../validacao/validarDia'

/** Limite de um período marcado de uma vez. */
const MAXIMO_DE_DIAS = 366

function preencher(data: string, dia: DiaDePonto = {}): FormularioDia {
  const texto = (minutos?: number) => (minutos === undefined ? '' : formatarHorario(minutos))
  return {
    data,
    tipo: dia.tipo ?? 'trabalho',
    horarios: {
      entrada: texto(dia.entrada),
      almoco: texto(dia.almoco),
      volta: texto(dia.volta),
      saida: texto(dia.saida),
    },
    pausas: (dia.pausas ?? []).map((p) => ({ inicio: texto(p.inicio), fim: texto(p.fim) })),
    viraNoite: ETAPAS.some((e) => (dia[e] ?? 0) >= 24 * 60),
    observacao: dia.observacao ?? '',
  }
}

interface Props {
  dataInicial: string
  /** Permite escolher o dia, para lançar um registro esquecido. */
  escolherData?: boolean
  aoFechar: () => void
}

/** Formulário para informar ou corrigir um dia: tipo, horários, pausas e observação. */
export function RegistroDialog({ dataInicial, escolherData = false, aoFechar }: Props) {
  const { dias } = usePonto()
  const agora = useAgora()
  const [form, setForm] = useState(() => preencher(dataInicial, dias[dataInicial]))
  const [ate, setAte] = useState(dataInicial)
  const [erros, setErros] = useState<ErrosDia>({})
  const { data, tipo, horarios, pausas, viraNoite } = form

  const resultado = validarDia(form, agora, dias[data])
  const temHorario = ETAPAS.some((e) => horarios[e] !== '')
  const permitePeriodo = tipo !== 'trabalho' && !(temHorario && tipo !== 'falta')

  function mudar(mudanca: Partial<FormularioDia>) {
    setForm((atual) => ({ ...atual, ...mudanca }))
    setErros({})
  }

  function mudarData(nova: string) {
    setForm(preencher(nova, dias[nova]))
    setAte(nova)
    setErros({})
  }

  const mudarHorario = (etapa: Etapa, valor: string) =>
    mudar({ horarios: { ...horarios, [etapa]: valor } })
  const mudarPausa = (indice: number, mudanca: Partial<FormularioDia['pausas'][number]>) =>
    mudar({ pausas: pausas.map((p, i) => (i === indice ? { ...p, ...mudanca } : p)) })

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    if (!permitePeriodo || ate === data) {
      if (salvarDia(data, resultado.dia)) aoFechar()
      return
    }
    if (ate < data || ate > somarDias(data, MAXIMO_DE_DIAS)) {
      setErros({ data: 'O último dia precisa ser depois do primeiro, em até um ano.' })
    } else if (tipo === 'falta' && ate > agora.dia) {
      setErros({ data: 'Uma falta não pode ser em um dia que ainda não chegou.' })
    } else if (salvarPeriodo(data, ate, resultado.dia)) aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>{dias[data] ? 'Corrigir dia' : 'Informar dia'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, pt: 1 }}>
            {escolherData ? (
              <CampoData label="Dia" valor={data} aoMudar={mudarData} />
            ) : (
              <TextField
                type="date"
                size="small"
                label="Dia"
                value={data}
                disabled
                slotProps={{ inputLabel: { shrink: true } }}
              />
            )}
            {permitePeriodo && <CampoData label="Até" valor={ate} aoMudar={setAte} />}
          </Box>
          {erros.data && (
            <Typography role="alert" variant="body2" color="error">
              {erros.data}
            </Typography>
          )}
          <Box role="group" aria-label="Tipo do dia" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {TIPOS_DE_DIA.map((t) => (
              <Chip
                key={t}
                label={NOMES_DOS_TIPOS[t]}
                color={t === tipo ? 'primary' : 'default'}
                variant={t === tipo ? 'filled' : 'outlined'}
                aria-pressed={t === tipo}
                onClick={() => mudar({ tipo: t })}
              />
            ))}
          </Box>
          {tipo === 'falta' ? (
            <Typography color="textSecondary">A meta do dia é descontada do seu saldo.</Typography>
          ) : (
            <>
              {tipo !== 'trabalho' && (
                <Typography color="textSecondary">
                  Não desconta do saldo. Preencha os horários só se você trabalhou.
                </Typography>
              )}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                {ETAPAS.map((etapa) => (
                  <TextField
                    key={etapa}
                    type="time"
                    label={NOMES[etapa]}
                    value={horarios[etapa]}
                    error={Boolean(erros[etapa])}
                    helperText={erros[etapa]}
                    onChange={(e) => mudarHorario(etapa, e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                ))}
                {pausas.map((pausa, i) => (
                  <Box
                    key={i}
                    sx={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 1, alignItems: 'center' }}
                  >
                    <TextField
                      type="time"
                      size="small"
                      label="Início da pausa"
                      value={pausa.inicio}
                      error={Boolean(erros.pausas)}
                      onChange={(e) => mudarPausa(i, { inicio: e.target.value })}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                    <TextField
                      type="time"
                      size="small"
                      label="Fim da pausa"
                      value={pausa.fim}
                      error={Boolean(erros.pausas)}
                      onChange={(e) => mudarPausa(i, { fim: e.target.value })}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                    <IconButton
                      aria-label={`Remover pausa ${i + 1}`}
                      onClick={() => mudar({ pausas: pausas.filter((_, j) => j !== i) })}
                    >
                      <IconeLixeira />
                    </IconButton>
                  </Box>
                ))}
              </Box>
              {erros.pausas && (
                <Typography role="alert" variant="body2" color="error">
                  {erros.pausas}
                </Typography>
              )}
              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <FormControlLabel
                  label="Passa da meia-noite"
                  control={<Switch checked={viraNoite} onChange={(_, v) => mudar({ viraNoite: v })} />}
                />
                <Button onClick={() => mudar({ pausas: [...pausas, { inicio: '', fim: '' }] })}>
                  Adicionar pausa
                </Button>
              </Box>
              {tipo === 'trabalho' && (
                <Typography variant="body2" color="textSecondary">
                  Em um dia sem almoço, deixe a saída para almoço e a volta em branco.
                </Typography>
              )}
            </>
          )}
          <TextField
            label="Observação"
            value={form.observacao}
            onChange={(e) => mudar({ observacao: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
          {resultado.ok && resultado.dia.saida !== undefined && (
            <Typography sx={{ fontWeight: 600 }}>
              Total: {formatarDuracao(minutosTrabalhados(resultado.dia))}
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          {dias[data] && (
            <Button
              color="error"
              sx={{ mr: 'auto' }}
              onClick={() => {
                if (salvarDia(data, null)) aoFechar()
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
