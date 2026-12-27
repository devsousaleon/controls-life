import { Button } from '@mui/material'
import { CartaoAviso } from '../../../compartilhado/design/CartaoAviso'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { rotinaStore } from '../composicao'
import { responderTarefa } from '../funcionalidades/acoes'
import { textoDoLembrete } from '../funcionalidades/textos'
import { useLembretes } from '../funcionalidades/useLembretes'
import { useRotina } from '../funcionalidades/useRotina'

/** Lembretes da rotina. Ficam ativos em qualquer módulo do sistema. */
export function RotinaAvisos() {
  const { agora, atual } = useLembretes()
  const { adiar } = useRotina().preferencias
  if (!atual) return null
  const { tarefa, data, chave } = atual

  return (
    <CartaoAviso
      {...textoDoLembrete(atual)}
      acoes={
        <>
          <Button
            variant="contained"
            onClick={() => responderTarefa(tarefa.id, data, 'iniciada')}
          >
            Iniciar
          </Button>
          <Button
            onClick={() =>
              tentarSalvar(() =>
                rotinaStore.adiarLembrete(chave, agora.minutos + adiar, agora.dia),
              )
            }
          >
            Adiar {adiar} min
          </Button>
          <Button onClick={() => responderTarefa(tarefa.id, data, 'pulada')}>Pular</Button>
        </>
      }
    />
  )
}
