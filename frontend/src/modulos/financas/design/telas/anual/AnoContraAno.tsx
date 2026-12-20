import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { variacaoPercentual, type ComparacaoAnos } from '../../../dominio/analise'
import { formatarReais } from '../../../dominio/dinheiro'

interface Props {
  ano: string
  comparacao: ComparacaoAnos
}

/** Diferença com sinal, em verde quando é boa e vermelho quando é ruim. */
function Diferenca({ atual, anterior, subirEhBom }: { atual: number; anterior: number; subirEhBom: boolean }) {
  const diferenca = atual - anterior
  const pct = variacaoPercentual(atual, anterior)
  if (diferenca === 0) return <Typography color="textSecondary">—</Typography>
  return (
    <Typography
      component="span"
      sx={{ fontWeight: 600, whiteSpace: 'nowrap', color: diferenca > 0 === subirEhBom ? 'success.main' : 'error.main' }}
    >
      {diferenca > 0 ? '+' : '−'}
      {formatarReais(Math.abs(diferenca))}
      {pct !== null && ` (${pct > 0 ? '+' : ''}${pct}%)`}
    </Typography>
  )
}

export function AnoContraAno({ ano, comparacao }: Props) {
  const { anoAnterior, atual, anterior, ate, temAnterior, categorias } = comparacao
  const ultimoDia = ate && dataDaChave(`${ano}-${ate}`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
  const linhas = [
    { nome: 'Ganhos', atual: atual.ganhos, anterior: anterior.ganhos, subirEhBom: true },
    { nome: 'Gastos', atual: atual.gastos, anterior: anterior.gastos, subirEhBom: false },
    { nome: 'Lucro', atual: atual.ganhos - atual.gastos, anterior: anterior.ganhos - anterior.gastos, subirEhBom: true },
    ...categorias.map((c) => ({ nome: c.nome, atual: c.atual, anterior: c.anterior, subirEhBom: false })),
  ]

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 0.5 }}>
        {ano} contra {anoAnterior}
      </Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>
        {ultimoDia ? `De 1º de janeiro a ${ultimoDia} nos dois anos, para comparar períodos iguais.` : 'Ano inteiro.'}
      </Typography>
      {!temAnterior ? (
        <Typography color="textSecondary">Nenhum lançamento em {anoAnterior} para comparar.</Typography>
      ) : (
        <Box sx={{ overflowX: 'auto' }}>
          <Box
            component="table"
            sx={{
              width: '100%',
              borderCollapse: 'collapse',
              fontVariantNumeric: 'tabular-nums',
              '& th, & td': { py: 1, px: 1, borderTop: 1, borderColor: 'divider', typography: 'body1' },
              '& th:first-of-type, & td:first-of-type': { pl: 0 },
              '& th:last-of-type, & td:last-of-type': { pr: 0 },
              '& thead th': { borderTop: 0, typography: 'body2', color: 'text.secondary', fontWeight: 400 },
            }}
          >
            <thead>
              <tr>
                <Box component="th" scope="col" sx={{ textAlign: 'left' }}>
                  Item
                </Box>
                <Box component="th" scope="col" sx={{ textAlign: 'right' }}>
                  {anoAnterior}
                </Box>
                <Box component="th" scope="col" sx={{ textAlign: 'right' }}>
                  {ano}
                </Box>
                <Box component="th" scope="col" sx={{ textAlign: 'right' }}>
                  Diferença
                </Box>
              </tr>
            </thead>
            <tbody>
              {linhas.map((linha, i) => (
                <Box
                  component="tr"
                  key={linha.nome}
                  // Separa os totais das categorias.
                  sx={i === 3 ? { '& th, & td': { borderTop: 2, borderColor: 'divider' } } : undefined}
                >
                  <Box component="th" scope="row" sx={{ textAlign: 'left', fontWeight: i < 3 ? 600 : 400 }}>
                    {linha.nome}
                  </Box>
                  <Box component="td" sx={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {formatarReais(linha.anterior)}
                  </Box>
                  <Box component="td" sx={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {formatarReais(linha.atual)}
                  </Box>
                  <Box component="td" sx={{ textAlign: 'right' }}>
                    <Diferenca {...linha} />
                  </Box>
                </Box>
              ))}
            </tbody>
          </Box>
        </Box>
      )}
    </Cartao>
  )
}
