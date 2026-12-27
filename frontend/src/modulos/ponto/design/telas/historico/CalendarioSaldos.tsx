import { Box, ButtonBase, Typography } from '@mui/material'
import {
  dataDaChave,
  diasDoCalendario,
  formatarSaldo,
} from '../../../../../compartilhado/funcionalidades/tempo'
import type { LinhaHistorico } from '../../../dominio/resumo'
import { NOMES_DOS_TIPOS } from '../../../funcionalidades/textos'

type Situacao = 'acima' | 'abaixo' | 'meta' | 'incompleto' | 'andamento' | 'livre'

const FUNDOS: Partial<Record<Situacao, string>> = {
  acima: 'success',
  abaixo: 'error',
  incompleto: 'warning',
  livre: 'info',
}
const LEGENDA = [
  { situacao: 'acima', nome: 'Acima da meta' },
  { situacao: 'abaixo', nome: 'Abaixo da meta' },
  { situacao: 'incompleto', nome: 'Incompleto' },
  { situacao: 'livre', nome: 'Não desconta' },
] as const

const fundo = (situacao?: Situacao) => {
  const cor = situacao && FUNDOS[situacao]
  return cor ? `color-mix(in srgb, var(--mui-palette-${cor}-main) 20%, transparent)` : 'action.hover'
}

function situacaoDe({ data, dia, saldo }: LinhaHistorico, hoje: string): Situacao {
  if (saldo === null) return data === hoje ? 'andamento' : 'incompleto'
  if (dia.tipo && dia.tipo !== 'falta' && saldo === 0) return 'livre'
  return saldo > 0 ? 'acima' : saldo < 0 ? 'abaixo' : 'meta'
}

function textoDe({ dia, saldo }: LinhaHistorico, situacao: Situacao): string {
  if (situacao === 'andamento') return 'Em andamento'
  if (saldo === null) return 'Sem saída'
  return situacao === 'livre' ? NOMES_DOS_TIPOS[dia.tipo ?? 'trabalho'] : formatarSaldo(saldo)
}

interface Props {
  mes: string
  hoje: string
  linhas: LinhaHistorico[]
  aoAbrir: (data: string) => void
}

/** Mês colorido pelo saldo de cada dia. Clicar em um dia abre o registro dele. */
export function CalendarioSaldos({ mes, hoje, linhas, aoAbrir }: Props) {
  const porDia = new Map(linhas.map((l) => [l.data, l]))
  const dias = diasDoCalendario(mes)
  const grade = { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0.75 }

  return (
    <>
      <Box aria-hidden sx={{ ...grade, mb: 0.75 }}>
        {dias.slice(0, 7).map((data) => (
          <Typography key={data} variant="body2" color="textSecondary" sx={{ textAlign: 'center' }}>
            {dataDaChave(data).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}
          </Typography>
        ))}
      </Box>
      <Box sx={grade}>
        {dias.map((data) => {
          if (!data.startsWith(mes)) return <span key={data} />
          const linha = porDia.get(data)
          const situacao = linha && situacaoDe(linha, hoje)
          const texto = linha && situacao ? textoDe(linha, situacao) : ''
          const nome = dataDaChave(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
          return (
            <ButtonBase
              key={data}
              aria-label={`${nome}: ${texto || 'sem registro'}`}
              aria-current={data === hoje ? 'date' : undefined}
              title={linha?.dia.observacao}
              onClick={() => aoAbrir(data)}
              sx={{
                flexDirection: 'column',
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                minHeight: { xs: 48, sm: 64 },
                p: 1,
                borderRadius: '8px',
                textAlign: 'left',
                bgcolor: fundo(situacao),
                outline: data === hoje ? '2px solid' : 'none',
                outlineColor: 'primary.main',
                '&:focus-visible': { outline: '2px solid', outlineColor: 'text.primary' },
              }}
            >
              <Typography component="span" variant="body2" color={linha ? 'textPrimary' : 'textSecondary'}>
                {Number(data.slice(8))}
              </Typography>
              <Typography
                component="span"
                noWrap
                sx={{ display: { xs: 'none', sm: 'block' }, maxWidth: '100%', fontSize: '0.875rem', fontWeight: 600 }}
              >
                {texto}
              </Typography>
            </ButtonBase>
          )
        })}
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
        {LEGENDA.map(({ situacao, nome }) => (
          <Typography
            key={situacao}
            variant="body2"
            sx={{ px: 1.25, py: 0.25, borderRadius: '6px', bgcolor: fundo(situacao) }}
          >
            {nome}
          </Typography>
        ))}
      </Box>
    </>
  )
}
