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
import { categoriasDe } from '../../dominio/categorias'
import { formatarDecimal } from '../../dominio/dinheiro'
import type { LancamentoFixo } from '../../dominio/tipos'
import { editarFixo } from '../../funcionalidades/acoes'
import { useFinancas } from '../../funcionalidades/useFinancas'
import { validarFixo, type ErrosFixo, type FormularioFixo } from '../../validacao/validarFixo'

interface Props {
  fixo: LancamentoFixo
  hoje: string
  aoFechar: () => void
}

/** Edita os próximos lançamentos de algo que se repete todo mês. */
export function FixoDialog({ fixo, hoje, aoFechar }: Props) {
  const livro = useFinancas()
  const categorias = [...new Set([...categoriasDe(livro, fixo.tipo), fixo.categoria])]
  const [erros, setErros] = useState<ErrosFixo>({})
  const [form, setForm] = useState<FormularioFixo>({
    tipo: fixo.tipo,
    nome: fixo.nome,
    valor: formatarDecimal(fixo.valor),
    categoria: fixo.categoria,
    dia: String(fixo.dia),
    observacao: fixo.observacao,
  })

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = validarFixo(form, hoje, categorias)
    if (!resultado.ok) setErros(resultado.erros)
    else if (editarFixo(fixo.id, resultado.campos, hoje)) aoFechar()
  }

  const campo = (id: 'nome' | 'valor' | 'categoria' | 'dia' | 'observacao') => ({
    value: form[id],
    error: Boolean(erros[id]),
    helperText: erros[id],
    onChange: (e: { target: { value: string } }) => {
      setForm({ ...form, [id]: e.target.value })
      setErros({})
    },
  })

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>Editar o que se repete</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2.5 }}>
          <Typography color="textSecondary">
            Vale para os próximos lançamentos. Os que já foram feitos não mudam.
          </Typography>
          <TextField label="Descrição" {...campo('nome')} />
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2.5 }}>
            <TextField label="Valor (R$)" {...campo('valor')} slotProps={{ htmlInput: { inputMode: 'decimal' } }} />
            <TextField label="Dia do mês" {...campo('dia')} slotProps={{ htmlInput: { inputMode: 'numeric' } }} />
          </Box>
          <TextField select label="Categoria" {...campo('categoria')}>
            {categorias.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Observação (opcional)" {...campo('observacao')} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={aoFechar}>Cancelar</Button>
          <Button type="submit" variant="contained">
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
