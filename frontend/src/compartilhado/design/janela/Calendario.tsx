import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Box, ButtonBase, IconButton, Typography } from '@mui/material'
import {
  dataDaChave,
  diasDoCalendario,
  diaValido,
  formatarData,
  semanaDoDia,
  somarDias,
  somarMeses,
} from '../../funcionalidades/tempo'
import { useAgora } from '../../funcionalidades/useAgora'
import { IconeSetaDireita, IconeSetaEsquerda } from '../icones'
import { Opcoes } from './Opcoes'

const TECLAS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
const SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

interface Props {
  /** Vazio quando nenhum dia foi escolhido. */
  valor: string
  minimo?: string
  maximo?: string
  /** Dias prontos, acima do mês. */
  atalhos?: { nome: string; dia: string }[]
  aoEscolher: (dia: string) => void
}

/** Mesmo dia em outro mês, ou o último dele quando é mais curto. */
function mudarMes(dia: string, quantidade: number): string {
  const mes = somarMeses(dia.slice(0, 7), quantidade)
  const mesmo = `${mes}-${dia.slice(8)}`
  return diaValido(mesmo) ? mesmo : somarDias(`${somarMeses(mes, 1)}-01`, -1)
}

/** Mês para escolher um dia. As setas andam pelos dias; Page Up e Page Down, pelos meses. */
export function Calendario({ valor, minimo = '', maximo = '9999', atalhos = [], aoEscolher }: Props) {
  const hoje = useAgora().dia
  const [foco, setFoco] = useState(diaValido(valor) ? valor : hoje)
  const [anterior, setAnterior] = useState(valor)
  const grade = useRef<HTMLDivElement>(null)
  const porTeclado = useRef(false)
  const mes = foco.slice(0, 7)

  // Um atalho pode levar a outro mês.
  if (valor !== anterior) {
    setAnterior(valor)
    if (diaValido(valor)) setFoco(valor)
  }

  useEffect(() => {
    if (!porTeclado.current) return
    porTeclado.current = false
    grade.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
  }, [foco])

  const permitido = (dia: string) => dia >= minimo && dia <= maximo

  function teclar(evento: KeyboardEvent) {
    const passo = TECLAS[evento.key]
    const meses = evento.key === 'PageUp' ? -1 : evento.key === 'PageDown' ? 1 : 0
    if (passo === undefined && !meses) return
    evento.preventDefault()
    const novo = passo === undefined ? mudarMes(foco, meses) : somarDias(foco, passo)
    if (!permitido(novo)) return
    porTeclado.current = true
    setFoco(novo)
  }

  const dias = diasDoCalendario(mes)
  /** Quando o dia em foco está fora do limite, Tab ainda precisa chegar a algum dia. */
  const alcancavel = permitido(foco) ? foco : dias.find((d) => d.startsWith(mes) && permitido(d))

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      {atalhos.length > 0 && (
        <Opcoes
          rotulo="Dias prontos"
          opcoes={atalhos.map(({ nome, dia }) => ({ valor: dia, nome }))}
          valor={valor}
          aoEscolher={aoEscolher}
        />
      )}
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Typography aria-live="polite" sx={{ flex: 1, pl: 1, fontWeight: 600 }}>
          {formatarData(dataDaChave(`${mes}-01`), { month: 'long', year: 'numeric' })}
        </Typography>
        <IconButton
          size="small"
          aria-label="Mês anterior"
          disabled={`${mes}-01` <= minimo}
          onClick={() => setFoco(mudarMes(foco, -1))}
        >
          <IconeSetaEsquerda fontSize="small" />
        </IconButton>
        <IconButton
          size="small"
          aria-label="Próximo mês"
          disabled={`${somarMeses(mes, 1)}-01` > maximo}
          onClick={() => setFoco(mudarMes(foco, 1))}
        >
          <IconeSetaDireita fontSize="small" />
        </IconButton>
      </Box>
      <Box
        ref={grade}
        role="group"
        aria-label="Dias do mês"
        onKeyDown={teclar}
        sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0.25, textAlign: 'center' }}
      >
        {semanaDoDia(hoje).map((dia, i) => (
          <Box key={dia} aria-hidden sx={{ fontSize: '0.75rem', color: 'text.secondary', pb: 0.25 }}>
            {SEMANA[i]}
          </Box>
        ))}
        {dias.map((dia) => {
          const escolhido = dia === valor
          return (
            <ButtonBase
              key={dia}
              disabled={!permitido(dia)}
              tabIndex={dia === alcancavel ? 0 : -1}
              aria-pressed={escolhido}
              aria-current={dia === hoje ? 'date' : undefined}
              aria-label={formatarData(dataDaChave(dia), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              onClick={() => aoEscolher(dia)}
              sx={{
                height: 34,
                borderRadius: '10px',
                border: 1,
                borderColor: dia === hoje ? 'primary.main' : 'transparent',
                fontFamily: 'inherit',
                fontSize: '0.875rem',
                fontWeight: escolhido ? 700 : 400,
                color: escolhido ? 'primary.contrastText' : dia.startsWith(mes) ? 'text.primary' : 'text.secondary',
                bgcolor: escolhido ? 'primary.main' : 'transparent',
                '&:hover': { bgcolor: escolhido ? 'primary.main' : 'action.selected' },
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 1 },
                '&.Mui-disabled': { opacity: 0.35 },
              }}
            >
              {Number(dia.slice(8))}
            </ButtonBase>
          )
        })}
      </Box>
    </Box>
  )
}
