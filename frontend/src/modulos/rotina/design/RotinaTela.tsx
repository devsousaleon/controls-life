import { useState } from 'react'
import { Box, Button, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { PaginaModulo } from '../../../compartilhado/design/PaginaModulo'
import {
  dataDaChave,
  formatarData,
  semanaDoDia,
  somarDias,
  somarMeses,
} from '../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { tarefasDoDia } from '../dominio/agenda'
import { textoDoProgresso } from '../funcionalidades/textos'
import { useRotina } from '../funcionalidades/useRotina'
import { TarefaDialog, type AberturaTarefa } from './componentes/TarefaDialog'
import { DiaTela } from './telas/dia/DiaTela'
import { MesTela } from './telas/mes/MesTela'
import { SemanaTela } from './telas/semana/SemanaTela'

type Visao = 'dia' | 'semana' | 'mes'

const VISOES: { id: Visao; nome: string }[] = [
  { id: 'dia', nome: 'Dia' },
  { id: 'semana', nome: 'Semana' },
  { id: 'mes', nome: 'Mês' },
]

function tituloDa(visao: Visao, dia: string): string {
  if (visao === 'dia') {
    return formatarData(dataDaChave(dia), { weekday: 'long', day: 'numeric', month: 'long' })
  }
  if (visao === 'mes') return formatarData(dataDaChave(dia), { month: 'long', year: 'numeric' })
  const semana = semanaDoDia(dia)
  const curta = (chave: string) =>
    dataDaChave(chave).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })
  return `${curta(semana[0]!)} a ${curta(semana[6]!)}`
}

function mover(visao: Visao, dia: string, sentido: 1 | -1): string {
  if (visao === 'dia') return somarDias(dia, sentido)
  if (visao === 'semana') return somarDias(dia, 7 * sentido)
  return `${somarMeses(dia.slice(0, 7), sentido)}-01`
}

export function RotinaTela() {
  const agora = useAgora()
  const agenda = useRotina()
  const [visao, setVisao] = useState<Visao>('mes')
  // Enquanto a pessoa não navega, acompanha o dia atual, inclusive na virada da meia-noite.
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [aberta, setAberta] = useState<AberturaTarefa | null>(null)
  const dia = escolhido ?? agora.dia

  const abrirDia = (data: string) => {
    setEscolhido(data)
    setVisao('dia')
  }
  const comuns = { agenda, agora, dia, aoAbrir: setAberta }

  return (
    <PaginaModulo
      visao={visao}
      titulo={tituloDa(visao, dia)}
      descricao={
        visao === 'dia'
          ? textoDoProgresso(tarefasDoDia(agenda, dia))
          : `Hoje: ${textoDoProgresso(tarefasDoDia(agenda, agora.dia)).toLowerCase()}`
      }
      acoes={
        <>
          <Box sx={{ bgcolor: 'background.paper', borderRadius: 1 }}>
            <Button onClick={() => setEscolhido(mover(visao, dia, -1))}>Anterior</Button>
            <Button onClick={() => setEscolhido(null)}>Hoje</Button>
            <Button onClick={() => setEscolhido(mover(visao, dia, 1))}>Próximo</Button>
          </Box>
          <ToggleButtonGroup
            exclusive
            size="small"
            color="primary"
            value={visao}
            aria-label="Visualização da rotina"
            onChange={(_, nova: Visao | null) => nova && setVisao(nova)}
          >
            {VISOES.map(({ id, nome }) => (
              <ToggleButton key={id} value={id} sx={{ px: 2 }}>
                {nome}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <Button
            variant="contained"
            onClick={() => setAberta({ data: visao === 'dia' ? dia : agora.dia })}
          >
            Nova tarefa
          </Button>
        </>
      }
    >
      {visao === 'dia' && <DiaTela {...comuns} />}
      {visao === 'semana' && <SemanaTela {...comuns} aoAbrirDia={abrirDia} />}
      {visao === 'mes' && <MesTela {...comuns} aoAbrirDia={abrirDia} />}
      {aberta && <TarefaDialog {...aberta} aoFechar={() => setAberta(null)} />}
    </PaginaModulo>
  )
}
