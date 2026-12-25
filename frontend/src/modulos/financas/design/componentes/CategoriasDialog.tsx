import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { categoriaExiste, categoriasDe } from '../../dominio/categorias'
import { formatarDecimal, lerDinheiro } from '../../dominio/dinheiro'
import { TIPOS, type LimiteCategoria, type TipoLancamento } from '../../dominio/tipos'
import { criarCategoria, definirLimites, removerCategoria } from '../../funcionalidades/acoes'
import { NOMES_TIPO } from '../../funcionalidades/textos'
import { useFinancas } from '../../funcionalidades/useFinancas'

const TAMANHO_NOME = 30

/** Cria e remove categorias e define quanto gastar por mês em cada uma. */
export function CategoriasDialog({ aoFechar }: { aoFechar: () => void }) {
  const livro = useFinancas()
  const [tipo, setTipo] = useState<TipoLancamento>('gasto')
  const [nova, setNova] = useState('')
  const [erroNova, setErroNova] = useState<string | null>(null)
  const [limites, setLimites] = useState<ReadonlyMap<string, string>>(
    () => new Map(livro.limites.map((l) => [l.categoria, formatarDecimal(l.valor)])),
  )
  const [invalidas, setInvalidas] = useState<string[]>([])

  function adicionar() {
    const nome = nova.trim()
    if (!nome) setErroNova('Informe um nome.')
    else if (nome.length > TAMANHO_NOME) setErroNova(`Use até ${TAMANHO_NOME} caracteres.`)
    else if (categoriaExiste(livro, tipo, nome)) setErroNova('Esta categoria já existe.')
    else if (criarCategoria(tipo, nome)) setNova('')
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const novos: LimiteCategoria[] = []
    const erros: string[] = []
    for (const categoria of categoriasDe(livro, 'gasto')) {
      const texto = limites.get(categoria)?.trim()
      if (!texto) continue
      const valor = lerDinheiro(texto)
      if (valor) novos.push({ categoria, valor })
      else erros.push(categoria)
    }
    if (erros.length) {
      setInvalidas(erros)
      setTipo('gasto')
      return
    }
    if (definirLimites(novos)) aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>Categorias e limites</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2 }}>
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            color="primary"
            aria-label="Tipo das categorias"
            value={tipo}
            onChange={(_, novo: TipoLancamento | null) => {
              if (!novo) return
              setTipo(novo)
              setErroNova(null)
            }}
          >
            {TIPOS.map((t) => (
              <ToggleButton key={t} value={t} sx={{ px: 0.5 }}>
                {NOMES_TIPO[t]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          {tipo === 'gasto' && (
            <Typography variant="body2" color="textSecondary">
              O limite é por mês. Deixe em branco para não ter limite.
            </Typography>
          )}
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
            {categoriasDe(livro, tipo).map((categoria) => (
              <Box component="li" key={categoria} sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 40 }}>
                <Typography sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{categoria}</Typography>
                {livro.categorias[tipo].includes(categoria) && (
                  <Button size="small" aria-label={`Remover ${categoria}`} onClick={() => removerCategoria(tipo, categoria)}>
                    Remover
                  </Button>
                )}
                {tipo === 'gasto' && (
                  <TextField
                    size="small"
                    placeholder="Sem limite"
                    value={limites.get(categoria) ?? ''}
                    error={invalidas.includes(categoria)}
                    helperText={invalidas.includes(categoria) ? 'Use um valor, como 500.' : undefined}
                    onChange={(e) => {
                      setLimites(new Map(limites).set(categoria, e.target.value))
                      setInvalidas(invalidas.filter((c) => c !== categoria))
                    }}
                    sx={{ width: 130 }}
                    slotProps={{ htmlInput: { inputMode: 'decimal', 'aria-label': `Limite de ${categoria} em reais` } }}
                  />
                )}
              </Box>
            ))}
          </Box>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
            <TextField
              fullWidth
              size="small"
              label="Nova categoria"
              value={nova}
              error={erroNova !== null}
              helperText={erroNova}
              onChange={(e) => {
                setNova(e.target.value)
                setErroNova(null)
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return
                e.preventDefault()
                adicionar()
              }}
            />
            <Button variant="outlined" sx={{ height: 40 }} onClick={adicionar}>
              Criar
            </Button>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={aoFechar}>Cancelar</Button>
          <Button type="submit" variant="contained">
            Salvar limites
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
