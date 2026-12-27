import { Step, StepLabel, Stepper, Typography, useMediaQuery, type Theme } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { formatarDuracao, formatarHorario } from '../../../../../compartilhado/funcionalidades/tempo'
import { etapasDoDia, preverHorarios, proximaEtapa, totalDePausas, type Turno } from '../../../dominio/jornada'
import { NOMES, textoDasPausas } from '../../../funcionalidades/textos'

/** As batidas do dia, com o horário registrado ou previsto, e as pausas. */
export function EtapasDoDia({ turno }: { turno: Turno }) {
  const estreita = useMediaQuery((tema: Theme) => tema.breakpoints.down('sm'))
  const { dia, plano, minutos } = turno
  const etapas = etapasDoDia(dia, plano)
  const proxima = proximaEtapa(dia, plano)
  const horarios = preverHorarios(dia, plano, minutos)

  return (
    <Cartao>
      <Stepper
        activeStep={proxima ? etapas.indexOf(proxima) : etapas.length}
        orientation={estreita ? 'vertical' : 'horizontal'}
        alternativeLabel={!estreita}
      >
        {etapas.map((etapa) => {
          const horario = horarios[etapa]
          const registrado = dia[etapa] !== undefined
          const situacao = registrado
            ? dia.manuais?.includes(etapa)
              ? 'Corrigido à mão'
              : 'Registrado'
            : horario === undefined
              ? 'A registrar'
              : 'Previsto'
          return (
            <Step key={etapa} completed={registrado}>
              <StepLabel>
                {NOMES[etapa]}
                <Typography
                  component="span"
                  sx={{
                    display: 'block',
                    fontSize: '1.6rem',
                    fontWeight: 700,
                    lineHeight: 1.3,
                    color: registrado ? 'text.primary' : 'text.secondary',
                  }}
                >
                  {horario === undefined ? '--:--' : formatarHorario(horario)}
                </Typography>
                <Typography component="span" variant="body2" color="textSecondary">
                  {situacao}
                </Typography>
              </StepLabel>
            </Step>
          )
        })}
      </Stepper>
      {dia.pausas && (
        <Typography color="textSecondary" sx={{ mt: 2, textAlign: { sm: 'center' } }}>
          Pausas: {textoDasPausas(dia)}, {formatarDuracao(totalDePausas(dia, minutos))} no total
        </Typography>
      )}
    </Cartao>
  )
}
