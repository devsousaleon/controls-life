import { useState } from 'react'
import { Box, Button, ButtonBase, Chip, MenuItem, TextField, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { formatarReais } from '../../../dominio/dinheiro'
import { efeitoNoCaixa } from '../../../dominio/resumo'
import { TIPOS, type Lancamento, type TipoLancamento } from '../../../dominio/tipos'
import { exportarCsv } from '../../../funcionalidades/exportarCsv'
import { NOMES_TIPO } from '../../../funcionalidades/textos'
import { CORES } from '../../cores'
import type { FiltroLista } from './filtro'

const COR_TIPO: Record<TipoLancamento, string> = {
  gasto: CORES.gastos,
  ganho: CORES.ganhos,
  investimento: CORES.investido,
  resgate: CORES.investido,
}

const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface Props {
  lancamentos: Lancamento[]
  periodo: string
  aoEditar: (lancamento: Lancamento) => void
  /** Filtro escolhido num dos cartões ao lado: resumo, categoria ou lugar. */
  filtro?: FiltroLista | null
  aoLimparFiltro?: () => void
}

export function ListaLancamentos({ lancamentos, periodo, aoEditar, filtro = null, aoLimparFiltro }: Props) {
  const [busca, setBusca] = useState('')
  const [tipo, setTipo] = useState<TipoLancamento | 'todos'>('todos')
  const procurado = normalizar(busca.trim())
  const visiveis = lancamentos.filter(
    (l) =>
      (tipo === 'todos' || l.tipo === tipo) &&
      (filtro === null || filtro.aceita(l)) &&
      normalizar(`${l.nome} ${l.categoria} ${l.observacao}`).includes(procurado),
  )

  return (
    <Cartao>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography variant="h2">Lançamentos</Typography>
        {lancamentos.length > 0 && (
          <Button onClick={() => exportarCsv(lancamentos, periodo)}>Exportar CSV</Button>
        )}
      </Box>
      {lancamentos.length === 0 ? (
        <Typography color="textSecondary" sx={{ py: 5, textAlign: 'center' }}>
          Nenhum lançamento neste mês.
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
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoLancamento | 'todos')}
            >
              <MenuItem value="todos">Todos</MenuItem>
              {TIPOS.map((t) => (
                <MenuItem key={t} value={t}>
                  {NOMES_TIPO[t]}
                </MenuItem>
              ))}
            </TextField>
          </Box>
          {filtro !== null && (
            <Box sx={{ mb: 1.5 }}>
              <Chip
                label={`${filtro.rotulo}: ${visiveis.length} ${visiveis.length === 1 ? 'lançamento' : 'lançamentos'}, ${formatarReais(
                  Math.abs(visiveis.reduce((soma, l) => soma + efeitoNoCaixa(l), 0)),
                )}`}
                onDelete={aoLimparFiltro}
                color="primary"
                variant="outlined"
                sx={{ maxWidth: '100%' }}
              />
            </Box>
          )}
          {visiveis.length === 0 && (
            <Typography color="textSecondary" sx={{ py: 4, textAlign: 'center' }}>
              Nenhum lançamento encontrado com esse filtro.
            </Typography>
          )}
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {visiveis.map((l) => {
              const efeito = efeitoNoCaixa(l)
              return (
                <Box component="li" key={l.id} sx={{ borderTop: 1, borderColor: 'divider' }}>
                  <ButtonBase
                    onClick={() => aoEditar(l)}
                    sx={{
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
                          l.categoria,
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
                        {efeito > 0 ? '+' : '−'} {formatarReais(l.valor)}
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
        </>
      )}
    </Cartao>
  )
}
