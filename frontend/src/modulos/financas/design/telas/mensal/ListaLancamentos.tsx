import { useState } from 'react'
import { Box, Button, ButtonBase, Chip, MenuItem, TextField, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import {
  filtrarCategoria,
  filtrarTipo,
  passaNosFiltros,
  valorComSinal,
  type Filtro,
  type FiltroTipo,
} from '../../../dominio/resumo'
import { TIPOS, type Lancamento, type TipoLancamento } from '../../../dominio/tipos'
import { exportarCsv } from '../../../funcionalidades/exportarCsv'
import { NOMES_FILTRO, NOMES_PAGAMENTO, NOMES_TIPO } from '../../../funcionalidades/textos'
import { useReais } from '../../../funcionalidades/useReais'
import { CORES } from '../../cores'
import { MenuLancamento, type AlvoDoMenu } from './MenuLancamento'

/** Um ano inteiro pode ter centenas de lançamentos; a lista cresce sob demanda. */
const POR_VEZ = 60

const COR_TIPO: Record<TipoLancamento, string> = {
  gasto: CORES.gastos,
  ganho: CORES.ganhos,
  investimento: CORES.investido,
  resgate: CORES.investido,
  fatura: 'text.disabled',
}

/** Só o cartão é indicado: a conta é o caso comum. */
const noCartao = (l: Lancamento) => l.pagamento === 'cartao' && NOMES_PAGAMENTO.cartao

const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface Props {
  lancamentos: Lancamento[]
  nomeDoPeriodo: string
  /** Parte do nome do arquivo exportado. */
  arquivo: string
  filtro: Filtro
  aoFiltrar: (filtro: Filtro) => void
  aoEditar: (lancamento: Lancamento) => void
}

export function ListaLancamentos({
  lancamentos,
  nomeDoPeriodo,
  arquivo,
  filtro,
  aoFiltrar,
  aoEditar,
}: Props) {
  const reais = useReais()
  const [busca, setBusca] = useState('')
  const [quantos, setQuantos] = useState(POR_VEZ)
  const [menu, setMenu] = useState<AlvoDoMenu | null>(null)
  const procurado = normalizar(busca.trim())
  const visiveis = lancamentos.filter(
    (l) =>
      passaNosFiltros(l, filtro) &&
      normalizar(`${l.nome} ${l.categoria} ${noCartao(l) || ''} ${l.observacao}`).includes(procurado),
  )

  return (
    <Cartao>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <Typography variant="h2">Lançamentos</Typography>
        {filtro.tipo !== 'todos' && (
          <Chip
            color="primary"
            label={`Filtro: ${NOMES_FILTRO[filtro.tipo]}`}
            onDelete={() => aoFiltrar(filtrarTipo(filtro, 'todos'))}
          />
        )}
        {filtro.categoria !== null && (
          <Chip
            color="primary"
            label={`Categoria: ${filtro.categoria}`}
            onDelete={() => aoFiltrar(filtrarCategoria(filtro, null))}
          />
        )}
        {lancamentos.length > 0 && (
          <Button sx={{ ml: 'auto' }} onClick={() => exportarCsv(lancamentos, arquivo)}>
            Exportar CSV
          </Button>
        )}
      </Box>
      {lancamentos.length === 0 ? (
        <Typography color="textSecondary" sx={{ py: 5, textAlign: 'center' }}>
          Nenhum lançamento {nomeDoPeriodo}.
        </Typography>
      ) : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 1.5, mb: 1.5 }}>
            <TextField
              size="small"
              type="search"
              label="Buscar"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            <TextField
              select
              size="small"
              label="Tipo"
              value={filtro.tipo}
              onChange={(e) => aoFiltrar(filtrarTipo(filtro, e.target.value as FiltroTipo))}
            >
              <MenuItem value="todos">Todos</MenuItem>
              {TIPOS.map((t) => (
                <MenuItem key={t} value={t}>
                  {NOMES_TIPO[t]}
                </MenuItem>
              ))}
              <MenuItem value="investido">{NOMES_FILTRO.investido}</MenuItem>
            </TextField>
          </Box>
          {visiveis.length === 0 && (
            <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center' }}>
              Nenhum lançamento encontrado com esse filtro.
            </Typography>
          )}
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {visiveis.slice(0, quantos).map((l) => {
              const efeito = valorComSinal(l)
              return (
                <Box component="li" key={l.id} sx={{ borderTop: 1, borderColor: 'divider' }}>
                  <ButtonBase
                    onClick={() => aoEditar(l)}
                    onContextMenu={(evento) => {
                      evento.preventDefault()
                      setMenu({ lancamento: l, x: evento.clientX, y: evento.clientY })
                    }}
                    sx={{
                      bgcolor: menu?.lancamento.id === l.id ? 'action.selected' : undefined,
                      width: '100%',
                      justifyContent: 'space-between',
                      gap: 2,
                      px: 0.5,
                      py: 1.25,
                      borderRadius: 1,
                      textAlign: 'left',
                      '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
                    }}
                  >
                    <Box component="span" sx={{ minWidth: 0 }}>
                      <Typography component="span" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                        {l.nome}
                      </Typography>
                      <Typography component="span" variant="body2" color="textSecondary">
                        {[
                          dataDaChave(l.data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }),
                          l.tipo !== 'fatura' && l.categoria,
                          noCartao(l),
                          l.parcela && `Parcela ${l.parcela.numero} de ${l.parcela.total}`,
                          l.fixoId && 'Fixo',
                          l.observacao,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </Typography>
                    </Box>
                    <Box component="span" sx={{ flex: 'none', textAlign: 'right' }}>
                      <Typography
                        component="span"
                        sx={{ display: 'block', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
                      >
                        {efeito > 0 ? '+' : '−'} {reais(l.valor)}
                      </Typography>
                      <Typography component="span" variant="body2" color="textSecondary">
                        <Box
                          component="span"
                          sx={{
                            display: 'inline-block',
                            width: 10,
                            height: 10,
                            mr: 0.75,
                            borderRadius: '3px',
                            bgcolor: COR_TIPO[l.tipo],
                          }}
                        />
                        {NOMES_TIPO[l.tipo]}
                      </Typography>
                    </Box>
                  </ButtonBase>
                </Box>
              )
            })}
          </Box>
          {visiveis.length > quantos && (
            <Button fullWidth onClick={() => setQuantos(quantos + POR_VEZ)}>
              Mostrar mais ({visiveis.length - quantos})
            </Button>
          )}
        </>
      )}
      {menu && <MenuLancamento alvo={menu} aoEditar={aoEditar} aoFechar={() => setMenu(null)} />}
    </Cartao>
  )
}
