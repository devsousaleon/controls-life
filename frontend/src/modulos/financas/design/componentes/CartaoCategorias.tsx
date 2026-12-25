import { useState } from 'react'
import { Box, Button, ButtonBase, Typography } from '@mui/material'
import { Cartao } from '../../../../compartilhado/design/Cartao'
import { gastosPorCategoria } from '../../dominio/resumo'
import type { Lancamento, LimiteCategoria } from '../../dominio/tipos'
import { useReais } from '../../funcionalidades/useReais'
import { CORES } from '../cores'
import { CategoriasDialog } from './CategoriasDialog'

interface Props {
  lancamentos: Lancamento[]
  /** Período de comparação e seu nome, ex.: "em novembro". */
  anteriores: Lancamento[]
  nomeAnterior: string
  /** Só faz sentido no mês. */
  limites?: LimiteCategoria[]
  /** Categorias filtradas na lista. */
  escolhidas: string[]
  aoEscolher: (categoria: string) => void
}

/** Gastos por categoria. Clicar em uma filtra a lista de lançamentos. */
export function CartaoCategorias({
  lancamentos,
  anteriores,
  nomeAnterior,
  limites = [],
  escolhidas,
  aoEscolher,
}: Props) {
  const reais = useReais()
  const [editando, setEditando] = useState(false)
  const gastos = gastosPorCategoria(lancamentos)
  const antes = new Map(gastosPorCategoria(anteriores).map((c) => [c.nome, c.valor]))
  const limiteDe = new Map(limites.map((l) => [l.categoria, l.valor]))
  // Uma categoria com limite aparece mesmo sem gastos, para mostrar quanto ainda há.
  const categorias = [
    ...gastos,
    ...limites
      .filter((l) => !gastos.some((g) => g.nome === l.categoria))
      .map((l) => ({ nome: l.categoria, valor: 0 })),
  ]
  const total = gastos.reduce((soma, c) => soma + c.valor, 0)
  const maior = Math.max(1, ...gastos.map((c) => c.valor))

  function detalhe(nome: string, valor: number): string | null {
    if (antes.size === 0) return null
    const diferenca = valor - (antes.get(nome) ?? 0)
    if (diferenca === 0) return 'Igual ao período anterior'
    return `${reais(Math.abs(diferenca))} a ${diferenca > 0 ? 'mais' : 'menos'}`
  }

  return (
    <Cartao>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="h2">Com o que gastei</Typography>
        <Button size="small" onClick={() => setEditando(true)}>
          Categorias e limites
        </Button>
      </Box>
      {categorias.length === 0 && (
        <Typography color="textSecondary" sx={{ mt: 1 }}>
          Nenhum gasto registrado neste período.
        </Typography>
      )}
      {categorias.length > 0 && antes.size > 0 && (
        <Typography variant="body2" color="textSecondary">
          Diferença para o que gastei {nomeAnterior}
        </Typography>
      )}
      <Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 1, p: 0, mx: -1 }}>
        {categorias.map(({ nome, valor }) => {
          const limite = limiteDe.get(nome)
          const usado = limite ? Math.round((valor / limite) * 100) : 0
          const passou = limite !== undefined && valor > limite
          const comparacao = detalhe(nome, valor)
          return (
            <li key={nome}>
              <ButtonBase
                aria-pressed={escolhidas.includes(nome)}
                onClick={() => aoEscolher(nome)}
                sx={{
                  display: 'block',
                  width: '100%',
                  px: 1,
                  py: 1,
                  borderRadius: 1,
                  textAlign: 'left',
                  bgcolor: escolhidas.includes(nome) ? 'action.selected' : undefined,
                  '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
                }}
              >
                <Box component="span" sx={{ display: 'flex', gap: 1, alignItems: 'baseline' }}>
                  <Typography component="span" sx={{ overflowWrap: 'anywhere' }}>
                    {nome}
                  </Typography>
                  <Typography component="span" variant="body2" color="textSecondary" sx={{ mr: 'auto' }}>
                    {total > 0 && `${Math.round((valor / total) * 100)}%`}
                  </Typography>
                  <Typography component="span" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {reais(valor)}
                  </Typography>
                </Box>
                <Box
                  component="span"
                  sx={{
                    display: 'block',
                    height: 10,
                    my: 0.5,
                    width: `${(valor / maior) * 100}%`,
                    bgcolor: CORES.gastos,
                    borderRadius: '0 4px 4px 0',
                  }}
                />
                {comparacao && (
                  <Typography component="span" variant="body2" color="textSecondary" sx={{ display: 'block' }}>
                    {comparacao}
                  </Typography>
                )}
                {limite !== undefined && (
                  <>
                    <Typography
                      component="span"
                      variant="body2"
                      sx={{ display: 'block', color: passou ? 'warning.main' : 'text.secondary' }}
                    >
                      {passou
                        ? `Passou ${reais(valor - limite)} do limite de ${reais(limite)}`
                        : `${usado}% do limite de ${reais(limite)}, restam ${reais(limite - valor)}`}
                    </Typography>
                    <Box
                      component="span"
                      sx={{ display: 'block', height: 5, mt: 0.5, borderRadius: 3, bgcolor: 'divider', overflow: 'hidden' }}
                    >
                      <Box
                        component="span"
                        sx={{
                          display: 'block',
                          height: '100%',
                          width: `${Math.min(100, usado)}%`,
                          bgcolor: passou ? 'warning.main' : 'primary.main',
                        }}
                      />
                    </Box>
                  </>
                )}
              </ButtonBase>
            </li>
          )
        })}
      </Box>
      {editando && <CategoriasDialog aoFechar={() => setEditando(false)} />}
    </Cartao>
  )
}
