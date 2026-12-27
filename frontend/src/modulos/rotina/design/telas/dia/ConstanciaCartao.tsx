import { useMemo } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { dataDaChave, somarDias } from '../../../../../compartilhado/funcionalidades/tempo'
import { resultadoDoDia, sequencia } from '../../../dominio/constancia'
import type { Agenda } from '../../../dominio/tipos'
import { DiaDoMapa } from '../../componentes/DiaDoMapa'

interface Props {
  agenda: Agenda
  hoje: string
  aoVerTudo: () => void
}

/** Resumo da constância: a sequência atual e os últimos sete dias. */
export function ConstanciaCartao({ agenda, hoje, aoVerTudo }: Props) {
  const { dias, semana } = useMemo(
    () => ({
      dias: sequencia(agenda, hoje),
      semana: Array.from({ length: 7 }, (_, i) => resultadoDoDia(agenda, somarDias(hoje, i - 6))),
    }),
    [agenda, hoje],
  )

  return (
    <Cartao>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Constância
      </Typography>
      <Typography>
        <Box component="span" sx={{ fontSize: '1.5rem', fontWeight: 700, color: 'primary.main' }}>
          {dias}
        </Box>{' '}
        {dias === 1 ? 'dia seguido' : 'dias seguidos'} com tudo concluído
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0.75, my: 1.5 }}>
        {semana.map((dia) => (
          <Box key={dia.data} sx={{ textAlign: 'center' }}>
            <DiaDoMapa dia={dia} hoje={hoje} />
            <Typography aria-hidden="true" variant="body2" color="textSecondary" sx={{ fontSize: '0.75rem', mt: 0.5 }}>
              {dataDaChave(dia.data).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}
            </Typography>
          </Box>
        ))}
      </Box>
      <Button onClick={aoVerTudo} sx={{ ml: -1 }}>
        Ver o mês
      </Button>
    </Cartao>
  )
}
