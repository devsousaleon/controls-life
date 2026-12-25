import { Button, Typography } from '@mui/material'
import { formatarDuracao } from '../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { minutosTrabalhados, proximaEtapa } from '../dominio/jornada'
import { baterPonto } from '../funcionalidades/acoes'
import { ACOES, mensagemDoDia } from '../funcionalidades/textos'
import { usePonto } from '../funcionalidades/usePonto'

/** Cartão do ponto na tela Hoje. */
export function PontoResumo() {
  const agora = useAgora()
  const { dias } = usePonto()
  const dia = dias[agora.dia] ?? {}
  const etapa = proximaEtapa(dia)

  return (
    <>
      <Typography sx={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.3 }}>
        {formatarDuracao(minutosTrabalhados(dia, agora.minutos))}
      </Typography>
      <Typography color="textSecondary">{mensagemDoDia(dia, agora.minutos)}</Typography>
      {etapa && (
        <Button variant="contained" sx={{ mt: 2 }} onClick={() => baterPonto(agora)}>
          {ACOES[etapa]}
        </Button>
      )}
    </>
  )
}
