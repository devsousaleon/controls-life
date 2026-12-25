import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { formatarDecimal, lerDinheiro } from '../../dominio/dinheiro'
import { efeitoNoCaixa, saldosAtuais } from '../../dominio/resumo'
import { TIPOS, type Lancamento, type TipoLancamento } from '../../dominio/tipos'
import { criarLancamento, editarLancamento, excluirLancamento } from '../../funcionalidades/acoes'
import { EXPLICACOES, NOMES_TIPO, PERGUNTAS } from '../../funcionalidades/textos'
import { useFinancas } from '../../funcionalidades/useFinancas'
import { useReais } from '../../funcionalidades/useReais'
import {
  validarLancamento,
  type ErrosLancamento,
  type FormularioLancamento,
} from '../../validacao/validarLancamento'

interface Props {
  hoje: string
  /** Data sugerida para um lançamento novo. */
  dataInicial: string
  /** Sem lançamento, abre para criar. */
  lancamento?: Lancamento
  aoFechar: () => void
}

export function LancamentoDialog({ hoje, dataInicial, lancamento, aoFechar }: Props) {
  const livro = useFinancas()
  const reais = useReais()
  /** Um backup pode trazer uma categoria que não está na lista; ela continua valendo. */
  const categoriasDe = (tipo: TipoLancamento) => [
    ...new Set([...livro.categorias[tipo], ...(lancamento?.tipo === tipo ? [lancamento.categoria] : [])]),
  ]
  const ehFixo = livro.fixos.some((f) => f.id === lancamento?.fixoId)
  const [mensal, setMensal] = useState(false)
  const [erros, setErros] = useState<ErrosLancamento>({})
  const [form, setForm] = useState<FormularioLancamento>({
    tipo: lancamento?.tipo ?? 'gasto',
    nome: lancamento?.nome ?? '',
    valor: lancamento ? formatarDecimal(lancamento.valor) : '',
    categoria: lancamento?.categoria ?? '',
    data: lancamento?.data ?? dataInicial,
    observacao: lancamento?.observacao ?? '',
  })

  const valor = lerDinheiro(form.valor)
  const caixaSemEste =
    saldosAtuais(livro).caixa - (lancamento ? efeitoNoCaixa(lancamento) : 0)
  const caixaDepois = valor ? caixaSemEste + efeitoNoCaixa({ tipo: form.tipo, valor }) : null

  function mudar(mudanca: Partial<FormularioLancamento>) {
    setForm((atual) => ({ ...atual, ...mudanca }))
    setErros({})
  }

  function mudarTipo(tipo: TipoLancamento) {
    mudar({ tipo, categoria: categoriasDe(tipo).includes(form.categoria) ? form.categoria : '' })
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = validarLancamento(form, hoje, categoriasDe(form.tipo))
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    const salvou = lancamento
      ? editarLancamento(lancamento.id, resultado.campos, mensal, hoje)
      : criarLancamento(resultado.campos, mensal, hoje)
    if (salvou) aoFechar()
  }

  const campo = (id: 'valor' | 'nome' | 'categoria' | 'data' | 'observacao') => ({
    value: form[id],
    error: Boolean(erros[id]),
    helperText: erros[id],
    onChange: (e: { target: { value: string } }) => mudar({ [id]: e.target.value }),
  })

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>{lancamento ? 'Editar lançamento' : 'Novo lançamento'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
          <Box>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              color="primary"
              aria-label="Tipo de lançamento"
              value={form.tipo}
              onChange={(_, tipo: TipoLancamento | null) => tipo && mudarTipo(tipo)}
            >
              {TIPOS.map((tipo) => (
                <ToggleButton key={tipo} value={tipo} sx={{ px: 0.5 }}>
                  {NOMES_TIPO[tipo]}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            {EXPLICACOES[form.tipo] && (
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                {EXPLICACOES[form.tipo]}
              </Typography>
            )}
          </Box>
          <TextField
            autoFocus
            label="Valor (R$)"
            {...campo('valor')}
            slotProps={{
              htmlInput: { inputMode: 'decimal', style: { fontSize: '1.5rem', fontWeight: 700 } },
            }}
          />
          <TextField label={PERGUNTAS[form.tipo]} {...campo('nome')} />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}>
            <TextField select label="Categoria" {...campo('categoria')}>
              {categoriasDe(form.tipo).map((categoria) => (
                <MenuItem key={categoria} value={categoria}>
                  {categoria}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              type="date"
              label="Data"
              {...campo('data')}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: hoje } }}
            />
          </Box>
          <TextField label="Observação (opcional)" {...campo('observacao')} />
          <FormControlLabel
            control={<Switch checked={mensal} onChange={(_, ligado) => setMensal(ligado)} />}
            label={ehFixo ? 'Usar estes dados também nos próximos meses' : 'Repetir todo mês'}
          />
          {caixaDepois !== null && !mensal && (
            <Typography color="textSecondary">
              Em caixa depois: <strong>{reais(caixaDepois)}</strong>
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          {lancamento && (
            <Button
              color="error"
              sx={{ mr: 'auto' }}
              onClick={() => {
                if (excluirLancamento(lancamento.id)) aoFechar()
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
