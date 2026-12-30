import { useState } from 'react'
import {
  Box,
  Button,
  IconButton,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { IconeEditar, IconeLixeira } from '../../../../compartilhado/design/icones'
import { CampoBloco } from '../../../../compartilhado/design/janela/CampoBloco'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { Opcoes } from '../../../../compartilhado/design/janela/Opcoes'
import { usoDasCategorias } from '../../dominio/categorias'
import { CATEGORIA_RESERVA, TIPOS_COM_CATEGORIA, type TipoLancamento } from '../../dominio/tipos'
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
    <Janela titulo="Categorias" aoFechar={aoFechar}>
      <Opcoes
        rotulo="Tipo das categorias"
        opcoes={TIPOS_COM_CATEGORIA.map((t) => ({ valor: t, nome: NOMES_TIPO[t] }))}
        valor={tipo}
        aoEscolher={(novo) => {
          setTipo(novo)
          setEditando(null)
          setErro(null)
        }}
      />
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <CampoBloco
            rotulo="Nova categoria"
            valor={nova}
            erro={erro?.onde === 'nova' && erro.texto}
            entrada={{
              onChange: (e) => {
                setNova(e.target.value)
                setErro(null)
              },
              onKeyDown: aoTeclarEnter(adicionar),
            }}
          />
        </Box>
        <Button variant="contained" sx={{ height: 40, mt: 1.25 }} onClick={adicionar}>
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
    </Janela>
  )
}
