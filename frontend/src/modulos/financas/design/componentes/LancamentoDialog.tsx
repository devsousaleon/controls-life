import { useRef, useState, type FormEvent } from 'react'
import {
  Autocomplete,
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
  createFilterOptions,
} from '@mui/material'
import { normalizar } from '../../../../compartilhado/funcionalidades/normalizar'
import { categoriasDe, sugestoesDeNome } from '../../dominio/categorias'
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

const filtrarSugestoes = createFilterOptions<string>({ limit: 6 })

interface Props {
  hoje: string
  /** Data sugerida para um lançamento novo. */
  dataInicial?: string
  /** Sem lançamento, abre para criar. */
  lancamento?: Lancamento
  /** Preenche um lançamento novo com os dados de outro. */
  modelo?: Lancamento
  aoDuplicar?: (lancamento: Lancamento) => void
  aoFechar: () => void
}

export function LancamentoDialog({ hoje, dataInicial = hoje, lancamento, modelo, aoDuplicar, aoFechar }: Props) {
  const livro = useFinancas()
  const reais = useReais()
  const campoValor = useRef<HTMLInputElement>(null)
  const base = lancamento ?? modelo
  /** Depois que a pessoa escolhe a categoria, a sugestão não a troca mais. */
  const [categoriaEscolhida, setCategoriaEscolhida] = useState(base !== undefined)
  const ehFixo = livro.fixos.some((f) => f.id === lancamento?.fixoId)
  const [mensal, setMensal] = useState(false)
  const [erros, setErros] = useState<ErrosLancamento>({})
  const [form, setForm] = useState<FormularioLancamento>({
    tipo: base?.tipo ?? 'gasto',
    nome: base?.nome ?? '',
    valor: base ? formatarDecimal(base.valor) : '',
    categoria: base?.categoria ?? '',
    data: lancamento?.data ?? dataInicial,
    observacao: base?.observacao ?? '',
  })
  // Um backup pode trazer uma categoria que não está na lista; ela continua valendo.
  const opcoesDe = (tipo: TipoLancamento) => [
    ...new Set([...categoriasDe(livro, tipo), ...(base?.tipo === tipo ? [base.categoria] : [])]),
  ]
  const sugestoes = sugestoesDeNome(livro, form.tipo)

  const valor = lerDinheiro(form.valor)
  const caixaSemEste =
    saldosAtuais(livro).caixa - (lancamento ? efeitoNoCaixa(lancamento) : 0)
  const caixaDepois = valor ? caixaSemEste + efeitoNoCaixa({ tipo: form.tipo, valor }) : null

  function mudar(mudanca: Partial<FormularioLancamento>) {
    setForm((atual) => ({ ...atual, ...mudanca }))
    setErros({})
  }

  function mudarTipo(tipo: TipoLancamento) {
    mudar({ tipo, categoria: opcoesDe(tipo).includes(form.categoria) ? form.categoria : '' })
  }

  /** Um nome já usado traz a categoria da última vez. */
  function mudarNome(nome: string) {
    const conhecida = sugestoes.find((s) => normalizar(s.nome) === normalizar(nome))
    const sugerir = !categoriaEscolhida && conhecida && opcoesDe(form.tipo).includes(conhecida.categoria)
    mudar({ nome, ...(sugerir && { categoria: conhecida.categoria }) })
  }

  function salvar(continuar: boolean) {
    const resultado = validarLancamento(form, hoje, opcoesDe(form.tipo))
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    const salvou = lancamento
      ? editarLancamento(lancamento.id, resultado.campos, mensal, hoje)
      : criarLancamento(resultado.campos, mensal, hoje)
    if (!salvou) return
    if (!continuar) {
      aoFechar()
      return
    }
    // Mantém tipo e data, que costumam se repetir em sequência.
    setForm({ ...form, nome: '', valor: '', categoria: '', observacao: '' })
    setCategoriaEscolhida(false)
    setMensal(false)
    campoValor.current?.focus()
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    salvar(false)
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
            inputRef={campoValor}
            label="Valor (R$)"
            {...campo('valor')}
            slotProps={{
              htmlInput: { inputMode: 'decimal', style: { fontSize: '1.5rem', fontWeight: 700 } },
            }}
          />
          <Autocomplete
            freeSolo
            disableClearable
            options={sugestoes.map((s) => s.nome)}
            filterOptions={filtrarSugestoes}
            value={form.nome}
            inputValue={form.nome}
            onInputChange={(_, nome) => {
              if (nome !== form.nome) mudarNome(nome)
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label={PERGUNTAS[form.tipo]}
                error={Boolean(erros.nome)}
                helperText={erros.nome}
              />
            )}
          />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}>
            <TextField
              select
              label="Categoria"
              {...campo('categoria')}
              onChange={(e) => {
                setCategoriaEscolhida(true)
                mudar({ categoria: e.target.value })
              }}
            >
              {opcoesDe(form.tipo).map((categoria) => (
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
        <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap' }}>
          {lancamento && (
            <Box sx={{ mr: 'auto' }}>
              <Button
                color="error"
                onClick={() => {
                  if (excluirLancamento(lancamento.id)) aoFechar()
                }}
              >
                Excluir
              </Button>
              {aoDuplicar && <Button onClick={() => aoDuplicar(lancamento)}>Duplicar</Button>}
            </Box>
          )}
          <Button onClick={aoFechar}>Cancelar</Button>
          {!lancamento && <Button onClick={() => salvar(true)}>Salvar e adicionar outro</Button>}
          <Button type="submit" variant="contained">
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
