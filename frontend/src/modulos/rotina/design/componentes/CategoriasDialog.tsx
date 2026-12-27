import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material'
import { IconeEditar, IconeLixeira } from '../../../../compartilhado/design/icones'
import { CampoBloco } from '../../../../compartilhado/design/janela/CampoBloco'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { Opcoes } from '../../../../compartilhado/design/janela/Opcoes'
import { CORES_CATEGORIA, type Categoria, type CorCategoria } from '../../dominio/tipos'
import { removerCategoria, salvarCategoria } from '../../funcionalidades/acoes'
import { CORES } from '../../funcionalidades/textos'
import { useRotina } from '../../funcionalidades/useRotina'
import { validarNome } from '../../validacao/validarNome'
import { MarcaCategoria } from './MarcaCategoria'

/** Cria, altera e remove categorias. Cada mudança vale na hora. */
export function CategoriasDialog({ aoFechar }: { aoFechar: () => void }) {
  const { categorias, tarefas } = useRotina()
  const [editando, setEditando] = useState<Categoria | null>(null)
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState<CorCategoria>(CORES_CATEGORIA[0])
  const [erro, setErro] = useState<string | null>(null)

  function preparar(categoria: Categoria | null) {
    setEditando(categoria)
    setNome(categoria?.nome ?? '')
    setCor(categoria?.cor ?? CORES_CATEGORIA[0])
    setErro(null)
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const problema = validarNome(nome, categorias, editando?.id)
    if (problema) setErro(problema)
    else if (salvarCategoria({ id: editando?.id, nome, cor })) preparar(null)
  }

  return (
    <Janela titulo="Categorias" aoFechar={aoFechar}>
      <Box component="form" noValidate onSubmit={enviar} sx={{ display: 'grid', gap: 1.5 }}>
        <CampoBloco
          rotulo={editando ? `Novo nome de ${editando.nome}` : 'Nova categoria'}
          valor={nome}
          erro={erro ?? undefined}
          entrada={{
            onChange: (e) => {
              setNome(e.target.value)
              setErro(null)
            },
          }}
        />
        <Opcoes
          rotulo="Cor da categoria"
          opcoes={CORES_CATEGORIA.map((opcao) => ({
            valor: opcao,
            nome: CORES[opcao].nome,
            cor: CORES[opcao].valor,
            icone: <Box component="span" sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: CORES[opcao].valor }} />,
          }))}
          valor={cor}
          aoEscolher={setCor}
        />
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
          {editando && <Button onClick={() => preparar(null)}>Cancelar</Button>}
          <Button type="submit" variant="contained">
            {editando ? 'Salvar' : 'Adicionar'}
          </Button>
        </Box>
      </Box>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {categorias.map((categoria) => {
          const uso = tarefas.filter((t) => t.categoriaId === categoria.id).length
          return (
            <Box
              component="li"
              key={categoria.id}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 52, borderTop: 1, borderColor: 'divider' }}
            >
              <MarcaCategoria categoria={categoria} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ overflowWrap: 'anywhere' }}>{categoria.nome}</Typography>
                <Typography variant="body2" color="textSecondary">
                  {uso === 1 ? '1 tarefa' : `${uso} tarefas`}
                </Typography>
              </Box>
              <Tooltip title="Editar">
                <IconButton aria-label={`Editar ${categoria.nome}`} onClick={() => preparar(categoria)}>
                  <IconeEditar fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Remover">
                <IconButton
                  aria-label={`Remover ${categoria.nome}`}
                  onClick={() => {
                    if (removerCategoria(categoria.id) && editando?.id === categoria.id) preparar(null)
                  }}
                >
                  <IconeLixeira fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          )
        })}
      </Box>
    </Janela>
  )
}
