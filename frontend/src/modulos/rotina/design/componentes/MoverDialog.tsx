import { useState } from 'react'
import { Typography } from '@mui/material'
import { Calendario } from '../../../../compartilhado/design/janela/Calendario'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { nomeDoDia, somarDias } from '../../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../../compartilhado/funcionalidades/useAgora'
import { repete, type Ocorrencia } from '../../dominio/agenda'
import { moverTarefa } from '../../funcionalidades/acoes'

interface Props {
  ocorrencia: Ocorrencia
  /** Dia sugerido. */
  sugestao: string
  aoFechar: () => void
}

export function MoverDialog({ ocorrencia, sugestao, aoFechar }: Props) {
  const hoje = useAgora().dia
  const [dia, setDia] = useState(sugestao)

  return (
    <Janela
      titulo={`Mover ${ocorrencia.tarefa.nome}`}
      acao="Mover"
      nota={`Para: ${nomeDoDia(dia, hoje)}`}
      aoFechar={aoFechar}
      aoEnviar={() => {
        if (dia === ocorrencia.data || moverTarefa(ocorrencia, dia)) aoFechar()
      }}
    >
      <Calendario
        valor={dia}
        atalhos={[
          { nome: 'Hoje', dia: hoje },
          { nome: 'Amanhã', dia: somarDias(hoje, 1) },
          { nome: 'Em uma semana', dia: somarDias(hoje, 7) },
        ]}
        aoEscolher={setDia}
      />
      {repete(ocorrencia.tarefa) && (
        <Typography variant="body2" color="textSecondary">
          Só esta vez muda de dia. A repetição continua igual.
        </Typography>
      )}
    </Janela>
  )
}
