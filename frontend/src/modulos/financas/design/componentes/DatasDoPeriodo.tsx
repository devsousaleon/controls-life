import { Box, Button } from '@mui/material'
import { CampoData } from '../../../../compartilhado/design/CampoData'
import { ultimosDias, type Intervalo } from '../../dominio/periodo'

interface Props {
  intervalo: Intervalo
  hoje: string
  aoMudar: (intervalo: Intervalo) => void
}

/** De uma data a outra, com alguns períodos prontos. */
export function DatasDoPeriodo({ intervalo, hoje, aoMudar }: Props) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, pt: 0.5 }}>
      <CampoData
        label="De"
        valor={intervalo.inicio}
        maximo={hoje}
        aoMudar={(inicio) => aoMudar({ inicio, fim: inicio > intervalo.fim ? inicio : intervalo.fim })}
      />
      <CampoData
        label="Até"
        valor={intervalo.fim}
        maximo={hoje}
        aoMudar={(fim) => aoMudar({ inicio: fim < intervalo.inicio ? fim : intervalo.inicio, fim })}
      />
      {[7, 30, 90].map((dias) => {
        const pronto = ultimosDias(dias, hoje)
        const ativo = pronto.inicio === intervalo.inicio && pronto.fim === intervalo.fim
        return (
          <Button
            key={dias}
            aria-pressed={ativo}
            variant={ativo ? 'contained' : 'text'}
            onClick={() => aoMudar(pronto)}
          >
            Últimos {dias} dias
          </Button>
        )
      })}
    </Box>
  )
}
