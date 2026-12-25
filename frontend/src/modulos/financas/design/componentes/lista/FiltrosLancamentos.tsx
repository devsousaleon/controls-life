import { useRef } from 'react'
import { Box, Button, Collapse, FormControlLabel, MenuItem, Switch, TextField } from '@mui/material'
import { useEstadoDaTela } from '../../../../../compartilhado/funcionalidades/estadoDaTela'
import { useAtalhos } from '../../../../../compartilhado/funcionalidades/useAtalhos'
import { categoriasDe } from '../../../dominio/categorias'
import { lerDinheiro } from '../../../dominio/dinheiro'
import { filtrosAtivos, type Filtros, type Ordem } from '../../../dominio/filtros'
import { TIPOS, type TipoLancamento } from '../../../dominio/tipos'
import { NOMES_TIPO } from '../../../funcionalidades/textos'
import { useFinancas } from '../../../funcionalidades/useFinancas'
import { useFiltros } from '../../../funcionalidades/useFiltros'

const ORDENS: { id: Ordem; nome: string }[] = [
  { id: 'recentes', nome: 'Mais recentes' },
  { id: 'antigos', nome: 'Mais antigos' },
  { id: 'maior', nome: 'Maior valor' },
  { id: 'menor', nome: 'Menor valor' },
]

/** Busca e filtros da lista. Atalho: "/" vai para a busca. */
export function FiltrosLancamentos() {
  const livro = useFinancas()
  const { filtros, mudar, limpar } = useFiltros()
  const [aberto, setAberto] = useEstadoDaTela('financas:maisFiltros', false)
  const busca = useRef<HTMLInputElement>(null)
  useAtalhos({ '/': () => busca.current?.focus() })

  const opcoes = (tipo: Filtros['tipo']) =>
    tipo === 'todos'
      ? [...new Set(TIPOS.flatMap((t) => categoriasDe(livro, t)))]
      : categoriasDe(livro, tipo)
  // Uma categoria removida continua na lista enquanto estiver filtrada, para poder ser desmarcada.
  const categorias = [...new Set([...opcoes(filtros.tipo), ...filtros.categorias])]
  const ativos = filtrosAtivos(filtros)

  function mudarTipo(tipo: TipoLancamento | 'todos') {
    const validas = opcoes(tipo)
    mudar({ tipo, categorias: filtros.categorias.filter((c) => validas.includes(c)) })
  }

  const campoValor = (id: 'minimo' | 'maximo', label: string) => {
    const texto = filtros[id].trim()
    return (
      <TextField
        size="small"
        label={label}
        value={filtros[id]}
        error={texto !== '' && lerDinheiro(texto) === null}
        onChange={(e) => mudar({ [id]: e.target.value })}
        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
      />
    )
  }

  return (
    <Box sx={{ mb: 1.5 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 1.5 }}>
        <TextField
          size="small"
          type="search"
          label="Buscar"
          inputRef={busca}
          value={filtros.busca}
          onChange={(e) => mudar({ busca: e.target.value })}
        />
        <TextField
          select
          size="small"
          label="Tipo"
          value={filtros.tipo}
          onChange={(e) => mudarTipo(e.target.value as TipoLancamento | 'todos')}
        >
          <MenuItem value="todos">Todos</MenuItem>
          {TIPOS.map((t) => (
            <MenuItem key={t} value={t}>
              {NOMES_TIPO[t]}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      <Collapse in={aberto} unmountOnExit>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, pt: 1.5 }}>
          <TextField
            select
            size="small"
            label="Categorias"
            value={filtros.categorias}
            onChange={(e) => mudar({ categorias: e.target.value as unknown as string[] })}
            slotProps={{
              inputLabel: { shrink: true },
              select: {
                multiple: true,
                displayEmpty: true,
                renderValue: (valor) => (valor as string[]).join(', ') || 'Todas',
              },
            }}
          >
            {categorias.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Ordem"
            value={filtros.ordem}
            onChange={(e) => mudar({ ordem: e.target.value as Ordem })}
          >
            {ORDENS.map(({ id, nome }) => (
              <MenuItem key={id} value={id}>
                {nome}
              </MenuItem>
            ))}
          </TextField>
          {campoValor('minimo', 'Valor mínimo')}
          {campoValor('maximo', 'Valor máximo')}
          <FormControlLabel
            control={<Switch checked={filtros.soFixos} onChange={(_, soFixos) => mudar({ soFixos })} />}
            label="Só fixos"
          />
        </Box>
      </Collapse>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1, mt: 0.5 }}>
        <FormControlLabel
          sx={{ mr: 'auto' }}
          control={
            <Switch
              size="small"
              checked={filtros.todoHistorico}
              onChange={(_, todoHistorico) => mudar({ todoHistorico })}
            />
          }
          label="Todo o histórico"
        />
        {ativos > 0 && (
          <Button size="small" onClick={limpar}>
            Limpar filtros ({ativos})
          </Button>
        )}
        <Button size="small" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
          {aberto ? 'Menos filtros' : 'Mais filtros'}
        </Button>
      </Box>
    </Box>
  )
}
