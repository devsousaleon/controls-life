import { Box, Button } from '@mui/material'
import { CampoData } from '../../../../compartilhado/design/CampoData'
import { ultimosDias, ultimosDozeMeses, type Intervalo } from '../../dominio/periodo'

interface Props {
  intervalo: Intervalo
  hoje: string
  aoMudar: (intervalo: Intervalo) => void
}

/** Escolhe um período pronto ou de uma data a outra. */
export function PeriodoLivre({ intervalo, hoje, aoMudar }: Props) {
  const prontos = [
    { nome: 'Últimos 30 dias', valor: ultimosDias(30, hoje) },
    { nome: 'Últimos 90 dias', valor: ultimosDias(90, hoje) },
    { nome: 'Últimos 12 meses', valor: ultimosDozeMeses(hoje) },
  ]
  return (
    <Box sx={{ display: 'grid', gap: 2, width: 272 }}>
      <Box sx={{ display: 'grid', justifyItems: 'start' }}>
        {prontos.map(({ nome, valor }) => {
          const ativo = valor.inicio === intervalo.inicio && valor.fim === intervalo.fim
          return (
            <Button key={nome} aria-pressed={ativo} variant={ativo ? 'contained' : 'text'} onClick={() => aoMudar(valor)}>
              {nome}
            </Button>
          )
        })}
      </Box>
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
    </Box>
  )
}
