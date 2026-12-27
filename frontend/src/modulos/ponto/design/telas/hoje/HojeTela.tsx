import { useState, type ReactNode } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { PaginaModulo } from '../../../../../compartilhado/design/PaginaModulo'
import {
  dataDaChave,
  formatarData,
  formatarDuracao,
  formatarHorario,
} from '../../../../../compartilhado/funcionalidades/tempo'
import {
  emTrabalho,
  metaDoDia,
  minutosTrabalhados,
  pausaAberta,
  preverHorarios,
  proximaEtapa,
  type Turno,
} from '../../../dominio/jornada'
import { alternarPausa, baterPonto } from '../../../funcionalidades/acoes'
import { acaoDoTurno, NOMES, NOMES_DOS_TIPOS } from '../../../funcionalidades/textos'
import { useTurno } from '../../../funcionalidades/useTurno'
import { RegistroDialog } from '../../componentes/RegistroDialog'
import { DiaIncompleto } from './DiaIncompleto'
import { EtapasDoDia } from './EtapasDoDia'
import { PreferenciasAviso } from './PreferenciasAviso'
import { ProgressoDoDia } from './ProgressoDoDia'
import { SemanaAtual } from './SemanaAtual'

function mensagemDoDia({ dia, plano, minutos }: Turno): string {
  const pausa = pausaAberta(dia)
  if (pausa) return `Em pausa desde ${formatarHorario(pausa.inicio)}.`
  const etapa = proximaEtapa(dia, plano)
  if (!etapa) return `Jornada encerrada, com ${formatarDuracao(minutosTrabalhados(dia))} trabalhadas.`
  if (etapa === 'entrada') {
    if (dia.tipo) return `${NOMES_DOS_TIPOS[dia.tipo]} hoje.`
    return plano.ativo
      ? 'Registre a entrada quando começar a trabalhar.'
      : 'Hoje é folga na sua jornada. O que você trabalhar conta como hora extra.'
  }
  const previsto = preverHorarios(dia, plano)[etapa]
  if (previsto === undefined) return 'Hoje não tem meta: tudo o que você trabalhar é hora extra.'
  if (minutos >= previsto) {
    return `Hora de bater o ponto: ${NOMES[etapa].toLowerCase()}, prevista para ${formatarHorario(previsto)}.`
  }
  const falta = `daqui a ${formatarDuracao(previsto - minutos)}`
  return etapa === 'saida'
    ? `Para fechar ${formatarDuracao(metaDoDia(dia, plano))}, saia às ${formatarHorario(previsto)}, ${falta}.`
    : `${NOMES[etapa]} às ${formatarHorario(previsto)}, ${falta}.`
}

export function HojeTela({ seletor }: { seletor: ReactNode }) {
  const { agora, turno } = useTurno()
  const [editando, setEditando] = useState(false)
  const { data, dia, plano, minutos } = turno
  const acao = acaoDoTurno(turno)
  const total = minutosTrabalhados(dia, minutos)
  const trabalhando = emTrabalho(dia) && !pausaAberta(dia)

  return (
    <PaginaModulo
      titulo={formatarData(dataDaChave(data), { weekday: 'long', day: 'numeric', month: 'long' })}
      descricao={`${formatarDuracao(total)} trabalhadas ${data === agora.dia ? 'hoje' : 'neste turno'}`}
      acoes={seletor}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        <DiaIncompleto hoje={data} />
        <Cartao
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 3,
            p: { xs: 3, sm: 5 },
          }}
        >
          <Box>
            <Typography
              component="p"
              sx={{
                fontSize: 'clamp(4rem, 2.5rem + 6vw, 6rem)',
                fontWeight: 700,
                lineHeight: 1,
                letterSpacing: '-0.04em',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatarHorario(agora.minutos)}
            </Typography>
            <Typography sx={{ mt: 1.5 }}>{mensagemDoDia(turno)}</Typography>
          </Box>
          <Box sx={{ display: 'grid', gap: 1, width: { xs: '100%', sm: 'auto' } }}>
            {acao && (
              <Button
                variant="contained"
                onClick={() => baterPonto(agora)}
                sx={{ fontSize: '1.2rem', px: 5, py: 2, borderRadius: '14px' }}
              >
                {acao}
              </Button>
            )}
            {trabalhando && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1 }}>
                <Button onClick={() => alternarPausa(agora)}>Iniciar pausa</Button>
                {proximaEtapa(dia, plano) === 'almoco' && (
                  <Button onClick={() => baterPonto(agora, true)}>Sair sem almoço</Button>
                )}
              </Box>
            )}
            <Button onClick={() => setEditando(true)}>{acao ? 'Bateu em outro horário?' : 'Corrigir o dia'}</Button>
          </Box>
          {dia.entrada !== undefined && <ProgressoDoDia total={total} meta={metaDoDia(dia, plano)} />}
        </Cartao>
        <EtapasDoDia turno={turno} />
        <SemanaAtual turno={turno} />
        <PreferenciasAviso />
      </Box>
      {editando && <RegistroDialog dataInicial={data} aoFechar={() => setEditando(false)} />}
    </PaginaModulo>
  )
}
