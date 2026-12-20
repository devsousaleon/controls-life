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
import { formatarDecimal, formatarReais, lerDinheiro } from '../../dominio/dinheiro'
import { efeitoNoCaixa, saldosAtuais } from '../../dominio/resumo'
import { categoriasDoTipo } from '../../dominio/organizacao'
import { TIPOS, type Lancamento, type TipoLancamento } from '../../dominio/tipos'
import { criarLancamento, editarLancamento, excluirLancamento } from '../../funcionalidades/acoes'
import { EXPLICACOES, NOMES_TIPO, PERGUNTAS } from '../../funcionalidades/textos'
import { useFinancas } from '../../funcionalidades/useFinancas'
import {
  validarLancamento,
  type ErrosLancamento,
  type FormularioLancamento,
} from '../../validacao/validarLancamento'

interface Props {
  hoje: string
  /** Sem lançamento, abre para criar. */
  lancamento?: Lancamento
  aoFechar: () => void
}

export function LancamentoDialog({ hoje, lancamento, aoFechar }: Props) {
  const livro = useFinancas()
  const ehFixo = livro.fixos.some((f) => f.id === lancamento?.fixoId)
  const [mensal, setMensal] = useState(false)
  const [erros, setErros] = useState<ErrosLancamento>({})
  const [form, setForm] = useState<FormularioLancamento>({
    tipo: lancamento?.tipo ?? 'gasto',
    nome: lancamento?.nome ?? '',
    valor: lancamento ? formatarDecimal(lancamento.valor) : '',
    categoria: lancamento?.categoria ?? '',
    data: lancamento?.data ?? hoje,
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
    mudar({ tipo, categoria: categoriasDoTipo(livro, tipo).some((c) => c.nome === form.categoria) ? form.categoria : '' })
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = validarLancamento(form, hoje, livro.categorias)
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    if (lancamento) editarLancamento(lancamento.id, resultado.campos, mensal, hoje)
    else criarLancamento(resultado.campos, mensal, hoje)
    aoFechar()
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
              {categoriasDoTipo(livro, form.tipo).map(({ nome, cor }) => (
                <MenuItem key={nome} value={nome}>
                  <Box
                    component="span"
                    sx={{ display: 'inline-block', width: 10, height: 10, mr: 1, borderRadius: '3px', bgcolor: cor }}
                  />
                  {nome}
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
              Em caixa depois: <strong>{formatarReais(caixaDepois)}</strong>
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          {lancamento && (
            <Button
              color="error"
              sx={{ mr: 'auto' }}
              onClick={() => {
                excluirLancamento(lancamento.id)
                aoFechar()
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
