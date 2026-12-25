import { useRef, useState } from 'react'
import { Button, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { CampoData } from '../../../compartilhado/design/CampoData'
import { GradeMeses } from '../../../compartilhado/design/GradeMeses'
import { PaginaModulo } from '../../../compartilhado/design/PaginaModulo'
import { SeletorPeriodo } from '../../../compartilhado/design/SeletorPeriodo'
import { useEstadoDaTela } from '../../../compartilhado/funcionalidades/estadoDaTela'
import {
  dataDaChave,
  diasDoCalendario,
  formatarData,
  semanaDoDia,
  somarDias,
  somarMeses,
} from '../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../compartilhado/funcionalidades/useAgora'
import { useAtalhos } from '../../../compartilhado/funcionalidades/useAtalhos'
import { buscarTarefas, progressoDoPeriodo, tarefasDoDia } from '../dominio/agenda'
import { textoDoPeriodo, textoDoProgresso } from '../funcionalidades/textos'
import { useRotina } from '../funcionalidades/useRotina'
import { ResultadosBusca } from './componentes/ResultadosBusca'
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

/** Dias mostrados em uma visão, sem os de outros meses que completam o calendário. */
function diasDa(visao: Visao, dia: string): string[] {
  if (visao === 'dia') return [dia]
  if (visao === 'semana') return semanaDoDia(dia)
  const mes = dia.slice(0, 7)
  return diasDoCalendario(mes).filter((data) => data.startsWith(mes))
}

export function RotinaTela() {
  const agora = useAgora()
  const agenda = useRotina()
  const [visao, setVisao] = useEstadoDaTela<Visao>('rotina:visao', 'mes')
  // Enquanto a pessoa não navega, acompanha o dia atual, inclusive na virada da meia-noite.
  const [escolhido, setEscolhido] = useEstadoDaTela<string | null>('rotina:dia', null)
  const [busca, setBusca] = useEstadoDaTela('rotina:busca', '')
  const campoBusca = useRef<HTMLInputElement>(null)
  const [aberta, setAberta] = useState<AberturaTarefa | null>(null)
  const dia = escolhido ?? agora.dia

  const abrirDia = (data: string) => {
    setEscolhido(data)
    setVisao('dia')
    setBusca('')
  }
  const novaTarefa = () => setAberta({ data: visao === 'dia' ? dia : agora.dia })
  useAtalhos({ n: novaTarefa, '/': () => campoBusca.current?.focus() })
  const diasVisiveis = diasDa(visao, dia)
  const comuns = { agenda, agora, dia, aoAbrir: setAberta }

  return (
    <PaginaModulo
      titulo={
        <SeletorPeriodo
          titulo={tituloDa(visao, dia)}
          aoAnterior={() => setEscolhido(mover(visao, dia, -1))}
          aoProximo={() => setEscolhido(mover(visao, dia, 1))}
          aoHoje={diasVisiveis.includes(agora.dia) ? undefined : () => setEscolhido(null)}
        >
          {(fechar) =>
            visao === 'mes' ? (
              <GradeMeses
                mes={dia.slice(0, 7)}
                aoEscolher={(mes) => {
                  setEscolhido(mes === agora.dia.slice(0, 7) ? null : `${mes}-01`)
                  fechar()
                }}
              />
            ) : (
              <CampoData label="Ir para o dia" valor={dia} autoFocus aoMudar={setEscolhido} />
            )
          }
        </SeletorPeriodo>
      }
      descricao={
        visao === 'dia'
          ? textoDoProgresso(tarefasDoDia(agenda, dia))
          : textoDoPeriodo(progressoDoPeriodo(agenda, diasVisiveis, agora.dia))
      }
      acoes={
        <>
          <TextField
            size="small"
            type="search"
            label="Buscar tarefa"
            value={busca}
            inputRef={campoBusca}
            onChange={(e) => setBusca(e.target.value)}
            sx={{ width: 170 }}
          />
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
            onClick={novaTarefa}
          >
            Nova tarefa
          </Button>
        </>
      }
    >
      {busca.trim() ? (
        <ResultadosBusca
          encontradas={buscarTarefas(agenda, busca, agora.dia)}
          hoje={agora.dia}
          aoAbrirDia={abrirDia}
        />
      ) : (
        <>
          {visao === 'dia' && <DiaTela {...comuns} />}
          {visao === 'semana' && <SemanaTela {...comuns} aoAbrirDia={abrirDia} />}
          {visao === 'mes' && <MesTela {...comuns} aoAbrirDia={abrirDia} />}
        </>
      )}
      {aberta && <TarefaDialog {...aberta} aoFechar={() => setAberta(null)} />}
    </PaginaModulo>
  )
}
