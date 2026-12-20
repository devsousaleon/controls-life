import { useState, type FormEvent } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import { usoDasCategorias } from '../../dominio/organizacao'
import { grupoDoTipo, OUTROS, PALETA, type Categoria, type GrupoCategoria } from '../../dominio/tipos'
import { criarCategoria, editarCategoria, esquecerRegra, excluirCategoria } from '../../funcionalidades/acoes'
import { NOMES_TIPO } from '../../funcionalidades/textos'
import { useFinancas } from '../../funcionalidades/useFinancas'
import { SeletorCor } from './SeletorCor'

const NOMES_GRUPO: Record<GrupoCategoria, string> = {
  gasto: 'Gastos',
  ganho: 'Ganhos',
  investimento: 'Investimentos',
}

/** Uma categoria: cor, nome editável, quantos lançamentos usam e excluir. */
function LinhaCategoria({ grupo, categoria, uso }: { grupo: GrupoCategoria; categoria: Categoria; uso: number }) {
  const { categorias } = useFinancas()
  const [nome, setNome] = useState(categoria.nome)
  const [erro, setErro] = useState<string | null>(null)
  const protegida = categoria.nome === OUTROS
  const outra = categorias[grupo].find(
    (c) => c.nome !== categoria.nome && c.nome.toLowerCase() === nome.trim().toLowerCase(),
  )

  function salvar(mudanca: Partial<Categoria>) {
    const nova = { nome: nome.trim(), cor: categoria.cor, ...mudanca }
    if (nova.nome === categoria.nome && nova.cor === categoria.cor) return
    const falha = editarCategoria(grupo, categoria.nome, nova)
    setErro(falha)
    if (falha) setNome(categoria.nome)
  }

  return (
    <Box component="li" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 1, borderTop: 1, borderColor: 'divider' }}>
      <Box sx={{ pt: 0.75 }}>
        <SeletorCor cor={categoria.cor} rotulo={categoria.nome} aoEscolher={(cor) => salvar({ cor })} />
      </Box>
      <TextField
        size="small"
        fullWidth
        value={nome}
        disabled={protegida}
        slotProps={{ htmlInput: { 'aria-label': `Nome de ${categoria.nome}` } }}
        error={Boolean(erro)}
        helperText={
          erro ??
          (outra
            ? `Ao salvar, junta com "${outra.nome}".`
            : `${uso === 1 ? '1 lançamento' : `${uso} lançamentos`}${protegida ? '. Recebe o que não tem categoria melhor.' : ''}`)
        }
        onChange={(e) => {
          setNome(e.target.value)
          setErro(null)
        }}
        onBlur={() => salvar({})}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            salvar({})
          }
          if (e.key === 'Escape') setNome(categoria.nome)
        }}
      />
      {!protegida && (
        <Button
          color="error"
          sx={{ mt: 0.25, flex: 'none' }}
          aria-label={`Excluir ${categoria.nome}`}
          onClick={() => excluirCategoria(grupo, categoria.nome)}
        >
          Excluir
        </Button>
      )}
    </Box>
  )
}

function NovaCategoria({ grupo }: { grupo: GrupoCategoria }) {
  const { categorias } = useFinancas()
  const [nome, setNome] = useState('')
  const [cor, setCor] = useState<string>(PALETA[categorias[grupo].length % PALETA.length]!)
  const [erro, setErro] = useState<string | null>(null)

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const falha = criarCategoria(grupo, { nome, cor })
    setErro(falha)
    if (!falha) {
      setNome('')
      setCor(PALETA[(categorias[grupo].length + 1) % PALETA.length]!)
    }
  }

  return (
    <Box component="form" onSubmit={enviar} noValidate sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mt: 2 }}>
      <Box sx={{ pt: 0.75 }}>
        <SeletorCor cor={cor} rotulo="nova categoria" aoEscolher={setCor} />
      </Box>
      <TextField
        size="small"
        fullWidth
        label="Nova categoria"
        value={nome}
        error={Boolean(erro)}
        helperText={erro}
        onChange={(e) => {
          setNome(e.target.value)
          setErro(null)
        }}
      />
      <Button type="submit" variant="outlined" sx={{ flex: 'none', mt: 0.25 }}>
        Adicionar
      </Button>
    </Box>
  )
}

/** Regras que o app aprendeu com as correções feitas na importação. */
function Regras({ grupo }: { grupo: GrupoCategoria }) {
  const { regras } = useFinancas()
  const doGrupo = regras.filter((r) => grupoDoTipo(r.tipo) === grupo)

  return (
    <Box sx={{ mt: 3 }}>
      <Typography sx={{ fontWeight: 600 }}>Lembradas da importação</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
        Quando você troca a categoria de um item ao importar, o app usa a sua escolha nas próximas vezes.
      </Typography>
      {doGrupo.length === 0 ? (
        <Typography variant="body2" color="textSecondary">
          Nenhuma ainda.
        </Typography>
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {doGrupo.map((regra) => (
            <Box
              component="li"
              key={regra.chave}
              sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, py: 0.75, borderTop: 1, borderColor: 'divider' }}
            >
              <Typography sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <Box component="span" sx={{ textTransform: 'capitalize' }}>
                  {regra.chave}
                </Box>
                {' → '}
                {regra.categoria}
                {grupo === 'investimento' && ` (${NOMES_TIPO[regra.tipo].toLowerCase()})`}
              </Typography>
              <Button size="small" onClick={() => esquecerRegra(regra.chave)}>
                Esquecer
              </Button>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  )
}

/** Criar, renomear, juntar, colorir e excluir categorias, e ver as regras aprendidas. */
export function CategoriasDialog({ aoFechar }: { aoFechar: () => void }) {
  const livro = useFinancas()
  const [grupo, setGrupo] = useState<GrupoCategoria>('gasto')
  const uso = usoDasCategorias(livro, grupo)

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="sm">
      <DialogTitle>Categorias</DialogTitle>
      <DialogContent>
        <Typography color="textSecondary" sx={{ mb: 1 }}>
          Renomeie para corrigir ou para juntar duas categorias. Excluir manda os lançamentos para "Outros".
        </Typography>
        <Tabs value={grupo} onChange={(_, novo: GrupoCategoria) => setGrupo(novo)} sx={{ mb: 1 }}>
          {(Object.keys(NOMES_GRUPO) as GrupoCategoria[]).map((g) => (
            <Tab key={g} value={g} label={NOMES_GRUPO[g]} />
          ))}
        </Tabs>
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {livro.categorias[grupo].map((categoria) => (
            // A chave inclui o nome: ao renomear, a linha recomeça com o nome salvo.
            <LinhaCategoria key={`${grupo}-${categoria.nome}`} grupo={grupo} categoria={categoria} uso={uso.get(categoria.nome) ?? 0} />
          ))}
        </Box>
        <NovaCategoria key={grupo} grupo={grupo} />
        <Regras grupo={grupo} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button variant="contained" onClick={aoFechar}>
          Pronto
        </Button>
      </DialogActions>
    </Dialog>
  )
}
