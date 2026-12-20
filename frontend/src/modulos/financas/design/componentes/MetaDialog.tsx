import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import { somarMeses } from '../../../../compartilhado/funcionalidades/tempo'
import { formatarDecimal, lerDinheiro } from '../../dominio/dinheiro'
import { PALETA, type Meta } from '../../dominio/tipos'
import { criarCategoria, excluirMeta, salvarMeta } from '../../funcionalidades/acoes'
import { useFinancas } from '../../funcionalidades/useFinancas'

/** Valor do campo de categoria que cria uma categoria com o nome da meta. */
const NOVA = '__nova__'

interface Props {
  hoje: string
  /** Sem meta, abre para criar. */
  meta?: Meta
  aoFechar: () => void
}

type Erros = Partial<Record<'nome' | 'alvo' | 'prazo' | 'guardadoAntes' | 'categoria', string>>

/** Criar ou editar um objetivo, como reserva de emergência ou viagem. */
export function MetaDialog({ hoje, meta, aoFechar }: Props) {
  const { categorias } = useFinancas()
  const mesAtual = hoje.slice(0, 7)
  const [form, setForm] = useState({
    nome: meta?.nome ?? '',
    alvo: meta ? formatarDecimal(meta.alvo) : '',
    prazo: meta?.prazo ?? somarMeses(mesAtual, 12),
    categoria: meta?.categoria ?? NOVA,
    guardadoAntes: meta ? formatarDecimal(meta.guardadoAntes) : '0,00',
  })
  const [erros, setErros] = useState<Erros>({})

  function mudar(mudanca: Partial<typeof form>) {
    setForm({ ...form, ...mudanca })
    setErros({})
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const nome = form.nome.trim()
    const alvo = lerDinheiro(form.alvo)
    const guardadoAntes = lerDinheiro(form.guardadoAntes || '0')
    const novos: Erros = {}
    if (!nome) novos.nome = 'Informe um nome.'
    if (!alvo) novos.alvo = 'Informe um valor maior que zero.'
    if (guardadoAntes === null) novos.guardadoAntes = 'Informe um valor, como 1.000,00.'
    if (!/^\d{4}-\d{2}$/.test(form.prazo)) novos.prazo = 'Escolha um mês.'
    else if (!meta && form.prazo < mesAtual) novos.prazo = 'Escolha este mês ou um mês futuro.'
    if (Object.keys(novos).length || !alvo || guardadoAntes === null) {
      setErros(novos)
      return
    }

    let categoria = form.categoria
    if (categoria === NOVA) {
      const existente = categorias.investimento.find((c) => c.nome.toLowerCase() === nome.toLowerCase())
      if (existente) categoria = existente.nome
      else {
        const erro = criarCategoria('investimento', { nome, cor: PALETA[categorias.investimento.length % PALETA.length]! })
        if (erro) {
          setErros({ categoria: erro })
          return
        }
        categoria = nome
      }
    }
    salvarMeta({ id: meta?.id, nome, alvo, prazo: form.prazo, categoria, guardadoAntes, criadaEm: meta?.criadaEm ?? hoje })
    aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>{meta ? 'Editar meta' : 'Nova meta'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
          <Typography color="textSecondary">
            O progresso conta os investimentos e resgates na categoria da meta, a partir de hoje.
          </Typography>
          <TextField
            autoFocus
            label="Nome"
            placeholder="Reserva de emergência"
            value={form.nome}
            error={Boolean(erros.nome)}
            helperText={erros.nome}
            onChange={(e) => mudar({ nome: e.target.value })}
          />
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TextField
              label="Quanto juntar (R$)"
              value={form.alvo}
              error={Boolean(erros.alvo)}
              helperText={erros.alvo}
              onChange={(e) => mudar({ alvo: e.target.value })}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
            <TextField
              type="month"
              label="Até"
              value={form.prazo}
              error={Boolean(erros.prazo)}
              helperText={erros.prazo}
              onChange={(e) => mudar({ prazo: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Box>
          <TextField
            select
            label="Categoria de investimento"
            value={form.categoria}
            error={Boolean(erros.categoria)}
            helperText={
              erros.categoria ??
              (form.categoria === NOVA
                ? 'Use esta categoria ao registrar o que guardar para a meta.'
                : 'Tudo o que for investido nesta categoria conta para a meta.')
            }
            onChange={(e) => mudar({ categoria: e.target.value })}
          >
            <MenuItem value={NOVA}>Nova categoria com o nome da meta</MenuItem>
            {categorias.investimento.map(({ nome }) => (
              <MenuItem key={nome} value={nome}>
                {nome}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Já guardado (R$)"
            value={form.guardadoAntes}
            error={Boolean(erros.guardadoAntes)}
            helperText={erros.guardadoAntes ?? 'O que você já tinha juntado para esta meta.'}
            onFocus={(e) => e.target.select()}
            onChange={(e) => mudar({ guardadoAntes: e.target.value })}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          {meta && (
            <Button
              color="error"
              sx={{ mr: 'auto' }}
              onClick={() => {
                excluirMeta(meta.id)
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
