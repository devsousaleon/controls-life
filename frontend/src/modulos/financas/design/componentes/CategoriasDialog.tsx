import { useState } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material'
import { IconeEditar, IconeLixeira } from '../../../../compartilhado/design/icones'
import { usoDasCategorias } from '../../dominio/categorias'
import { CATEGORIA_RESERVA, TIPOS, type TipoLancamento } from '../../dominio/tipos'
import { criarCategoria, removerCategoria, renomearCategoria } from '../../funcionalidades/acoes'
import { NOMES_TIPO } from '../../funcionalidades/textos'
import { useFinancas } from '../../funcionalidades/useFinancas'
import { validarCategoria } from '../../validacao/validarCategoria'

/** Cria, renomeia e remove as categorias de cada tipo. Cada mudança vale na hora. */
export function CategoriasDialog({ aoFechar }: { aoFechar: () => void }) {
  const livro = useFinancas()
  const [tipo, setTipo] = useState<TipoLancamento>('gasto')
  const [nova, setNova] = useState('')
  const [editando, setEditando] = useState<{ de: string; para: string } | null>(null)
  const [erro, setErro] = useState<{ onde: 'nova' | 'edicao'; texto: string } | null>(null)
  const uso = usoDasCategorias(livro, tipo)

  function adicionar() {
    const problema = validarCategoria(livro, tipo, nova)
    if (problema) setErro({ onde: 'nova', texto: problema })
    else if (criarCategoria(tipo, nova)) setNova('')
  }

  function salvarEdicao() {
    if (!editando) return
    const problema = validarCategoria(livro, tipo, editando.para, editando.de)
    if (problema) setErro({ onde: 'edicao', texto: problema })
    else if (editando.para.trim() === editando.de || renomearCategoria(tipo, editando.de, editando.para)) {
      setEditando(null)
    }
  }

  const aoTeclarEnter = (acao: () => void) => (evento: { key: string; preventDefault(): void }) => {
    if (evento.key !== 'Enter') return
    evento.preventDefault()
    acao()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="xs">
      <DialogTitle>Categorias</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, alignContent: 'start' }}>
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
            setEditando(null)
            setErro(null)
          }}
        >
          {TIPOS.map((t) => (
            <ToggleButton key={t} value={t} sx={{ px: 0.5 }}>
              {NOMES_TIPO[t]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <TextField
            fullWidth
            size="small"
            label="Nova categoria"
            value={nova}
            error={erro?.onde === 'nova'}
            helperText={erro?.onde === 'nova' ? erro.texto : undefined}
            onChange={(e) => {
              setNova(e.target.value)
              setErro(null)
            }}
            onKeyDown={aoTeclarEnter(adicionar)}
          />
          <Button variant="contained" sx={{ height: 40 }} onClick={adicionar}>
            Adicionar
          </Button>
        </Box>
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {livro.categorias[tipo].map((categoria) => (
            <Box
              component="li"
              key={categoria}
              sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minHeight: 52, borderTop: 1, borderColor: 'divider' }}
            >
              {editando?.de === categoria ? (
                <>
                  <TextField
                    autoFocus
                    fullWidth
                    size="small"
                    value={editando.para}
                    error={erro?.onde === 'edicao'}
                    helperText={erro?.onde === 'edicao' ? erro.texto : undefined}
                    onChange={(e) => {
                      setEditando({ de: categoria, para: e.target.value })
                      setErro(null)
                    }}
                    onKeyDown={aoTeclarEnter(salvarEdicao)}
                    slotProps={{ htmlInput: { 'aria-label': `Novo nome de ${categoria}` } }}
                    sx={{ my: 1 }}
                  />
                  <Button onClick={salvarEdicao}>Salvar</Button>
                </>
              ) : (
                <>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ overflowWrap: 'anywhere' }}>{categoria}</Typography>
                    <Typography variant="body2" color="textSecondary">
                      {categoria === CATEGORIA_RESERVA ? 'Recebe o que fica sem categoria. ' : ''}
                      {uso.get(categoria) === 1 ? '1 lançamento' : `${uso.get(categoria) ?? 0} lançamentos`}
                    </Typography>
                  </Box>
                  {categoria !== CATEGORIA_RESERVA && (
                    <>
                      <Tooltip title="Renomear">
                        <IconButton
                          aria-label={`Renomear ${categoria}`}
                          onClick={() => {
                            setEditando({ de: categoria, para: categoria })
                            setErro(null)
                          }}
                        >
                          <IconeEditar fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Remover">
                        <IconButton aria-label={`Remover ${categoria}`} onClick={() => removerCategoria(tipo, categoria)}>
                          <IconeLixeira fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </>
                  )}
                </>
              )}
            </Box>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={aoFechar}>Fechar</Button>
      </DialogActions>
    </Dialog>
  )
}
