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
import { formatarDecimal, lerDinheiro } from '../../dominio/dinheiro'
import { CATEGORIA_RESERVA, TIPOS_COM_CATEGORIA, type TipoLancamento } from '../../dominio/tipos'
import { criarCategoria, editarCategoria, removerCategoria } from '../../funcionalidades/acoes'
import { NOMES_TIPO } from '../../funcionalidades/textos'
import { useFinancas } from '../../funcionalidades/useFinancas'
import { useReais } from '../../funcionalidades/useReais'
import { validarCategoria } from '../../validacao/validarCategoria'

/** Cria, renomeia e remove as categorias de cada tipo. Cada mudança vale na hora. */
export function CategoriasDialog({ aoFechar }: { aoFechar: () => void }) {
  const livro = useFinancas()
  const reais = useReais()
  const [tipo, setTipo] = useState<TipoLancamento>('gasto')
  const [nova, setNova] = useState('')
  const [editando, setEditando] = useState<{ de: string; para: string; limite: string } | null>(null)
  const [erro, setErro] = useState<{ onde: 'nova' | 'edicao' | 'limite'; texto: string } | null>(null)
  const uso = usoDasCategorias(livro, tipo)

  function adicionar() {
    const problema = validarCategoria(livro, tipo, nova)
    if (problema) setErro({ onde: 'nova', texto: problema })
    else if (criarCategoria(tipo, nova)) setNova('')
  }

  function salvarEdicao() {
    if (!editando) return
    const { de, para } = editando
    const problema = de === CATEGORIA_RESERVA ? null : validarCategoria(livro, tipo, para, de)
    const limite = editando.limite.trim() ? lerDinheiro(editando.limite) : null
    if (problema) setErro({ onde: 'edicao', texto: problema })
    else if (editando.limite.trim() && !limite) setErro({ onde: 'limite', texto: 'Informe um valor, como 400,00.' })
    else {
      const mudou = para.trim() !== de || limite !== (livro.limites[de] ?? null)
      if (!mudou || editarCategoria(tipo, de, para, limite)) setEditando(null)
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
                  label="Nome"
                  disabled={categoria === CATEGORIA_RESERVA}
                  value={editando.para}
                  error={erro?.onde === 'edicao'}
                  helperText={erro?.onde === 'edicao' ? erro.texto : undefined}
                  onChange={(e) => {
                    setEditando({ ...editando, para: e.target.value })
                    setErro(null)
                  }}
                  onKeyDown={aoTeclarEnter(salvarEdicao)}
                  slotProps={{ htmlInput: { 'aria-label': `Novo nome de ${categoria}` } }}
                  sx={{ my: 1 }}
                />
                {tipo === 'gasto' && (
                  <TextField
                    fullWidth
                    size="small"
                    label="Limite por mês"
                    placeholder="Sem limite"
                    value={editando.limite}
                    error={erro?.onde === 'limite'}
                    helperText={erro?.onde === 'limite' ? erro.texto : undefined}
                    onChange={(e) => {
                      setEditando({ ...editando, limite: e.target.value })
                      setErro(null)
                    }}
                    onKeyDown={aoTeclarEnter(salvarEdicao)}
                    slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                    sx={{ my: 1 }}
                  />
                )}
                <Button onClick={salvarEdicao}>Salvar</Button>
              </>
            ) : (
              <>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ overflowWrap: 'anywhere' }}>{categoria}</Typography>
                  <Typography variant="body2" color="textSecondary">
                    {categoria === CATEGORIA_RESERVA ? 'Recebe o que fica sem categoria. ' : ''}
                    {uso.get(categoria) === 1 ? '1 lançamento' : `${uso.get(categoria) ?? 0} lançamentos`}
                    {tipo === 'gasto' && livro.limites[categoria] !== undefined && `, limite de ${reais(livro.limites[categoria])} por mês`}
                  </Typography>
                </Box>
                {/* "Outros" não muda de nome, mas pode ter limite. */}
                {(categoria !== CATEGORIA_RESERVA || tipo === 'gasto') && (
                  <Tooltip title="Editar">
                    <IconButton
                      aria-label={`Editar ${categoria}`}
                      onClick={() => {
                        const limite = tipo === 'gasto' ? livro.limites[categoria] : undefined
                        setEditando({ de: categoria, para: categoria, limite: limite ? formatarDecimal(limite) : '' })
                        setErro(null)
                      }}
                    >
                      <IconeEditar fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
                {categoria !== CATEGORIA_RESERVA && (
                  <Tooltip title="Remover">
                    <IconButton aria-label={`Remover ${categoria}`} onClick={() => removerCategoria(tipo, categoria)}>
                      <IconeLixeira fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </>
            )}
          </Box>
        ))}
      </Box>
    </Janela>
  )
}
