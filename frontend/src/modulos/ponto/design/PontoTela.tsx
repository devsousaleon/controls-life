import { lazy, Suspense } from 'react'
import { ToggleButton, ToggleButtonGroup } from '@mui/material'
import { useEstadoDaTela } from '../../../compartilhado/funcionalidades/estadoDaTela'
import { HojeTela } from './telas/hoje/HojeTela'

// Carregada só ao abrir, porque traz a biblioteca de gráficos.
const HistoricoTela = lazy(() => import('./telas/historico/HistoricoTela'))

type Aba = 'hoje' | 'historico'

export function PontoTela() {
  const [aba, setAba] = useEstadoDaTela<Aba>('ponto:aba', 'hoje')

  const seletor = (
    <ToggleButtonGroup
      exclusive
      size="small"
      color="primary"
      value={aba}
      aria-label="Visualização do ponto"
      onChange={(_, nova: Aba | null) => nova && setAba(nova)}
    >
      <ToggleButton value="hoje" sx={{ px: 2 }}>
        Hoje
      </ToggleButton>
      <ToggleButton value="historico" sx={{ px: 2 }}>
        Histórico
      </ToggleButton>
    </ToggleButtonGroup>
  )

  return aba === 'hoje' ? (
    <HojeTela seletor={seletor} />
  ) : (
    <Suspense fallback={seletor}>
      <HistoricoTela seletor={seletor} />
    </Suspense>
  )
}
