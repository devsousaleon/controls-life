import { Button } from '@mui/material'
import { CartaoAviso } from '../../../compartilhado/design/CartaoAviso'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { rotinaStore } from '../composicao'
import { responderLembrete } from '../funcionalidades/acoes'
import { textoDoLembrete } from '../funcionalidades/textos'
import { useLembretes } from '../funcionalidades/useLembretes'

const ADIAR_MINUTOS = 10

/** Lembretes da rotina. Ficam ativos em qualquer módulo do sistema. */
export function RotinaAvisos() {
  const { agora, atual } = useLembretes()
  if (!atual) return null
  const { tarefa, data, chave } = atual

  return (
    <CartaoAviso
      {...textoDoLembrete(atual)}
      acoes={
        <>
          <Button
            variant="contained"
            onClick={() => responderLembrete(tarefa.id, data, 'iniciada')}
          >
            Iniciar
          </Button>
          <Button
            onClick={() =>
              tentarSalvar(() =>
                rotinaStore.adiarLembrete(chave, agora.minutos + ADIAR_MINUTOS, agora.dia),
              )
            }
          >
            Adiar {ADIAR_MINUTOS} min
          </Button>
          <Button onClick={() => responderLembrete(tarefa.id, data, 'pulada')}>Pular</Button>
        </>
      }
    />
  )
}
