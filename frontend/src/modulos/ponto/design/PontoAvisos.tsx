import { Button } from '@mui/material'
import { CartaoAviso } from '../../../compartilhado/design/CartaoAviso'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { pontoStore } from '../composicao'
import { baterPonto } from '../funcionalidades/acoes'
import { ACOES, textoDoAviso } from '../funcionalidades/textos'
import { useAvisoPonto } from '../funcionalidades/useAvisoPonto'

const ADIAR_MINUTOS = 5

/** Avisos do ponto. Ficam ativos em qualquer módulo do sistema. */
export function PontoAvisos() {
  const { aviso, agora } = useAvisoPonto()
  if (aviso?.tipo !== 'hora') return null

  return (
    <CartaoAviso
      {...textoDoAviso(aviso)}
      acoes={
        <>
          <Button variant="contained" onClick={() => baterPonto(agora)}>
            {ACOES[aviso.etapa]}
          </Button>
          <Button
            onClick={() =>
              tentarSalvar(() => pontoStore.adiarAviso(aviso.chave, agora.minutos + ADIAR_MINUTOS))
            }
          >
            Lembrar em {ADIAR_MINUTOS} min
          </Button>
        </>
      }
    />
  )
}
