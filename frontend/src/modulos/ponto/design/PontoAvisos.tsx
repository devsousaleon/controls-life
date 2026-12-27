import { Button } from '@mui/material'
import { CartaoAviso } from '../../../compartilhado/design/CartaoAviso'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { pontoStore } from '../composicao'
import { baterPonto } from '../funcionalidades/acoes'
import { ACOES, textoDoAviso } from '../funcionalidades/textos'
import { useAvisoPonto } from '../funcionalidades/useAvisoPonto'
import { useBandeja } from '../funcionalidades/useBandeja'

/** Avisos do ponto e ligação com a bandeja. Ficam ativos em qualquer módulo do sistema. */
export function PontoAvisos() {
  const { aviso, agora, turno, preferencias } = useAvisoPonto()
  useBandeja(turno)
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
              tentarSalvar(() => pontoStore.adiarAviso(aviso.chave, turno.minutos + preferencias.adiar))
            }
          >
            Lembrar em {preferencias.adiar} min
          </Button>
        </>
      }
    />
  )
}
