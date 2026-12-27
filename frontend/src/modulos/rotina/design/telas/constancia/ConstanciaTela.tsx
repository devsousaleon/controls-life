import { useMemo } from 'react'
import { Box, ButtonBase, LinearProgress, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { constanciaPorTarefa, mapaDoMes, sequencia } from '../../../dominio/constancia'
import { DIAS_SEMANA } from '../../../funcionalidades/textos'
import { DiaDoMapa } from '../../componentes/DiaDoMapa'
import type { PropsDaTela } from '../propsDaTela'

interface Props extends Omit<PropsDaTela, 'aoAbrir'> {
  aoAbrirDia: (data: string) => void
}

/** Mapa do mês, sequência atual e quanto cada tarefa que se repete foi cumprida. */
export function ConstanciaTela({ agenda, agora, dia, aoAbrirDia }: Props) {
  const mes = dia.slice(0, 7)
  const hoje = agora.dia
  const mapa = useMemo(() => mapaDoMes(agenda, mes), [agenda, mes])
  const { dias, tarefas } = useMemo(
    () => ({ dias: sequencia(agenda, hoje), tarefas: constanciaPorTarefa(agenda, hoje) }),
    [agenda, hoje],
  )

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2.5,
        alignItems: 'start',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '1.2fr 1fr' },
      }}
    >
      <Cartao>
        <Typography variant="h2">Mapa do mês</Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          Quanto mais forte a cor, maior a parte concluída do dia.
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0.75 }}>
          {DIAS_SEMANA.map(({ curto }) => (
            <Typography key={curto} variant="body2" color="textSecondary" sx={{ textAlign: 'center' }}>
              {curto}
            </Typography>
          ))}
          {mapa.map((item) => (
            <ButtonBase key={item.data} onClick={() => aoAbrirDia(item.data)} sx={{ borderRadius: '8px' }}>
              <DiaDoMapa dia={item} hoje={hoje} apagado={!item.data.startsWith(mes)} />
            </ButtonBase>
          ))}
        </Box>
      </Cartao>
      <Box sx={{ display: 'grid', gap: 2.5 }}>
        <Cartao>
          <Typography variant="h2">Sequência atual</Typography>
          <Typography sx={{ fontSize: '2rem', fontWeight: 700, color: 'primary.main' }}>
            {dias} {dias === 1 ? 'dia' : 'dias'}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Dias seguidos com todas as tarefas concluídas. Tarefas puladas e dias sem tarefas não
            interrompem.
          </Typography>
        </Cartao>
        <Cartao>
          <Typography variant="h2" sx={{ mb: 1 }}>
            Por tarefa, nos últimos 30 dias
          </Typography>
          {tarefas.length === 0 && (
            <Typography color="textSecondary">Aparece quando houver tarefas que se repetem.</Typography>
          )}
          {tarefas.map(({ nome, total, concluidas }) => {
            const porcento = Math.round((concluidas / total) * 100)
            return (
              <Box key={nome} sx={{ py: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mb: 0.5 }}>
                  <Typography sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{nome}</Typography>
                  <Typography color="textSecondary" sx={{ flex: 'none' }}>
                    {concluidas} de {total} · {porcento}%
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={porcento}
                  aria-label={nome}
                  sx={{ height: 6, borderRadius: 3 }}
                />
              </Box>
            )
          })}
        </Cartao>
      </Box>
    </Box>
  )
}
