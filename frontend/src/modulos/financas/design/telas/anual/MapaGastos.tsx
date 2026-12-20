import { Box, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave } from '../../../../../compartilhado/funcionalidades/tempo'
import { gastosPorCategoriaEMes } from '../../../dominio/analise'
import { formatarReais } from '../../../dominio/dinheiro'
import type { Lancamento } from '../../../dominio/tipos'

const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

interface Props {
  ano: string
  lancamentos: Lancamento[]
  /** Cor de cada categoria. */
  corDe: (categoria: string) => string
  aoAbrirMes: (mes: string) => void
}

/**
 * Categorias nas linhas e meses nas colunas. A cor de cada célula é relativa à própria
 * categoria, para mostrar em que época do ano cada uma pesa mais.
 */
/** Texto escuro sobre cores claras (amarelo, verde) e branco sobre as escuras. */
function textoSobre(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const luz = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  return luz > 0.25 ? '#16181c' : '#fff'
}

export function MapaGastos({ ano, lancamentos, corDe, aoAbrirMes }: Props) {
  const linhas = gastosPorCategoriaEMes(lancamentos, ano)
  const meses = Array.from({ length: 12 }, (_, i) => `${ano}-${String(i + 1).padStart(2, '0')}`)
  if (linhas.length === 0) return null

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 0.5 }}>
        Gastos por categoria em cada mês
      </Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
        Quanto mais forte a cor, mais a categoria pesou naquele mês em comparação com o resto do ano.
      </Typography>
      <Box sx={{ overflowX: 'auto' }}>
        <Box
          component="table"
          sx={{
            width: '100%',
            minWidth: 720,
            borderCollapse: 'separate',
            borderSpacing: 3,
            fontVariantNumeric: 'tabular-nums',
            '& th, & td': { typography: 'body2', p: 0 },
          }}
        >
          <thead>
            <tr>
              <Box component="th" scope="col" sx={{ textAlign: 'left', color: 'text.secondary', fontWeight: 400 }}>
                Categoria
              </Box>
              {meses.map((mes) => (
                <Box component="th" scope="col" key={mes} sx={{ color: 'text.secondary', fontWeight: 400, textTransform: 'capitalize' }}>
                  {dataDaChave(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                </Box>
              ))}
              <Box component="th" scope="col" sx={{ textAlign: 'right', color: 'text.secondary', fontWeight: 400, pl: 1 }}>
                Total
              </Box>
            </tr>
          </thead>
          <tbody>
            {linhas.map(({ nome, meses: valores, total }) => {
              const maior = Math.max(1, ...valores)
              return (
                <tr key={nome}>
                  <Box component="th" scope="row" sx={{ textAlign: 'left', fontWeight: 400, pr: 1, whiteSpace: 'nowrap' }}>
                    <Box
                      component="span"
                      sx={{ display: 'inline-block', width: 10, height: 10, mr: 0.75, borderRadius: '3px', bgcolor: corDe(nome) }}
                    />
                    {nome}
                  </Box>
                  {valores.map((valor, i) => (
                    <Box
                      component="td"
                      key={meses[i]}
                      title={`${nome}, ${dataDaChave(`${meses[i]}-01`).toLocaleDateString('pt-BR', { month: 'long' })}: ${formatarReais(valor)}`}
                      onClick={() => aoAbrirMes(meses[i]!)}
                      sx={{
                        height: 34,
                        minWidth: 44,
                        borderRadius: '6px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        // Mínimo de 12% para um valor pequeno ainda aparecer.
                        bgcolor:
                          valor > 0
                            ? `color-mix(in srgb, ${corDe(nome)} ${Math.round(12 + 88 * (valor / maior))}%, transparent)`
                            : 'action.hover',
                        color: valor / maior > 0.55 ? textoSobre(corDe(nome)) : 'text.primary',
                        '&:hover': { outline: '2px solid', outlineColor: 'text.primary' },
                      }}
                    >
                      {valor > 0 ? compacto.format(valor / 100) : ''}
                    </Box>
                  ))}
                  <Box component="td" sx={{ textAlign: 'right', fontWeight: 600, pl: 1, whiteSpace: 'nowrap' }}>
                    {formatarReais(total)}
                  </Box>
                </tr>
              )
            })}
          </tbody>
        </Box>
      </Box>
    </Cartao>
  )
}
