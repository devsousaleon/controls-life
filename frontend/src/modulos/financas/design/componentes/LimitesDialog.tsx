import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import { formatarDecimal, formatarReais, lerDinheiro } from '../../dominio/dinheiro'
import { sugestaoDeLimite } from '../../dominio/planejamento'
import { definirLimites } from '../../funcionalidades/acoes'
import { useFinancas } from '../../funcionalidades/useFinancas'

interface Props {
  /** Mês usado para sugerir limites pela média dos 3 anteriores. */
  mes: string
  aoFechar: () => void
}

/** Quanto se pode gastar por mês em cada categoria. Em branco, a categoria fica sem limite. */
export function LimitesDialog({ mes, aoFechar }: Props) {
  const livro = useFinancas()
  const categorias = livro.categorias.gasto
  const [valores, setValores] = useState<Record<string, string>>(() =>
    Object.fromEntries(categorias.map((c) => [c.nome, livro.limites[c.nome] ? formatarDecimal(livro.limites[c.nome]!) : ''])),
  )
  const [erros, setErros] = useState<Record<string, boolean>>({})
  const total = Object.values(valores).reduce((soma, v) => soma + (lerDinheiro(v) ?? 0), 0)

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const limites: Record<string, number> = {}
    const comErro: Record<string, boolean> = {}
    for (const [nome, texto] of Object.entries(valores)) {
      if (!texto.trim()) continue
      const valor = lerDinheiro(texto)
      if (valor === null) comErro[nome] = true
      else limites[nome] = valor
    }
    if (Object.keys(comErro).length) {
      setErros(comErro)
      return
    }
    definirLimites(limites)
    aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="sm">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>Limites por mês</DialogTitle>
        <DialogContent>
          <Typography color="textSecondary" sx={{ mb: 2 }}>
            Quanto você quer gastar no máximo por mês em cada categoria. Deixe em branco para não ter limite.
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.5 }}>
            {categorias.map(({ nome, cor }) => {
              const sugestao = sugestaoDeLimite(livro.lancamentos, mes, nome)
              return (
                <Box
                  component="li"
                  key={nome}
                  sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 160px', alignItems: 'start', gap: 2 }}
                >
                  <Box sx={{ pt: 1 }}>
                    <Typography>
                      <Box
                        component="span"
                        sx={{ display: 'inline-block', width: 10, height: 10, mr: 1, borderRadius: '3px', bgcolor: cor }}
                      />
                      {nome}
                    </Typography>
                    {sugestao !== null && (
                      <Button
                        size="small"
                        sx={{ ml: -0.75, mt: 0.25 }}
                        onClick={() => setValores((atuais) => ({ ...atuais, [nome]: formatarDecimal(sugestao) }))}
                      >
                        Usar a média: {formatarReais(sugestao)}
                      </Button>
                    )}
                  </Box>
                  <TextField
                    size="small"
                    label="R$ por mês"
                    value={valores[nome] ?? ''}
                    error={erros[nome]}
                    helperText={erros[nome] ? 'Valor inválido' : undefined}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => {
                      const texto = e.target.value
                      setValores((atuais) => ({ ...atuais, [nome]: texto }))
                      setErros({})
                    }}
                    slotProps={{ htmlInput: { inputMode: 'decimal', 'aria-label': `Limite de ${nome}` } }}
                  />
                </Box>
              )
            })}
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
            <Typography color="textSecondary">Total por mês</Typography>
            <Typography sx={{ fontWeight: 700 }}>{formatarReais(total)}</Typography>
          </Box>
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
