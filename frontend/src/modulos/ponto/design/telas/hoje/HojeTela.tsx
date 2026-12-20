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
import { useAgora } from '../../../../../compartilhado/funcionalidades/useAgora'
import { minutosTrabalhados, preverHorarios, proximaEtapa } from '../../../dominio/jornada'
import type { DiaDePonto } from '../../../dominio/tipos'
import { baterPonto } from '../../../funcionalidades/acoes'
import { ACOES, NOMES } from '../../../funcionalidades/textos'
import { usePonto } from '../../../funcionalidades/usePonto'
import { RegistroDialog } from '../../componentes/RegistroDialog'
import { EtapasDoDia } from './EtapasDoDia'
import { PreferenciasAviso } from './PreferenciasAviso'

function mensagemDoDia(dia: DiaDePonto, agora: number): string {
  const etapa = proximaEtapa(dia)
  if (!etapa) return `Jornada encerrada, com ${formatarDuracao(minutosTrabalhados(dia))} trabalhadas.`
  const previsto = preverHorarios(dia)[etapa]
  if (previsto === undefined) return 'Registre a entrada quando começar a trabalhar.'
  return agora >= previsto
    ? `Hora de bater o ponto: ${NOMES[etapa].toLowerCase()}, prevista para ${formatarHorario(previsto)}.`
    : `${NOMES[etapa]} às ${formatarHorario(previsto)}, daqui a ${formatarDuracao(previsto - agora)}.`
}

export function HojeTela({ seletor }: { seletor: ReactNode }) {
  const agora = useAgora()
  const { dias } = usePonto()
  const [editando, setEditando] = useState(false)
  const dia = dias[agora.dia] ?? {}
  const etapa = proximaEtapa(dia)

  return (
    <PaginaModulo
      titulo={formatarData(dataDaChave(agora.dia), { weekday: 'long', day: 'numeric', month: 'long' })}
      descricao={`${formatarDuracao(minutosTrabalhados(dia, agora.minutos))} trabalhadas hoje`}
      acoes={seletor}
    >
      <Box sx={{ display: 'grid', gap: 2.5 }}>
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
            <Typography sx={{ mt: 1.5 }}>{mensagemDoDia(dia, agora.minutos)}</Typography>
          </Box>
          <Box sx={{ display: 'grid', gap: 1, width: { xs: '100%', sm: 'auto' } }}>
            {etapa && (
              <Button
                variant="contained"
                onClick={() => baterPonto(agora)}
                sx={{ fontSize: '1.2rem', px: 5, py: 2, borderRadius: '14px' }}
              >
                {ACOES[etapa]}
              </Button>
            )}
            <Button onClick={() => setEditando(true)}>
              {etapa ? 'Bateu em outro horário?' : 'Corrigir horários'}
            </Button>
          </Box>
        </Cartao>
        <EtapasDoDia dia={dia} />
        <PreferenciasAviso />
      </Box>
      {editando && <RegistroDialog dataInicial={agora.dia} aoFechar={() => setEditando(false)} />}
    </PaginaModulo>
  )
}
