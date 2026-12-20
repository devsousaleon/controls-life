import { Step, StepLabel, Stepper, Typography, useMediaQuery, type Theme } from '@mui/material'
import { Cartao } from '../../../../../compartilhado/design/Cartao'
import { formatarHorario } from '../../../../../compartilhado/funcionalidades/tempo'
import { preverHorarios, proximaEtapa } from '../../../dominio/jornada'
import { ETAPAS, type DiaDePonto } from '../../../dominio/tipos'
import { NOMES } from '../../../funcionalidades/textos'

/** As quatro batidas do dia, com o horário registrado ou previsto. */
export function EtapasDoDia({ dia }: { dia: DiaDePonto }) {
  const estreita = useMediaQuery((tema: Theme) => tema.breakpoints.down('sm'))
  const proxima = proximaEtapa(dia)
  const horarios = preverHorarios(dia)

  return (
    <Cartao>
      <Stepper
        activeStep={proxima ? ETAPAS.indexOf(proxima) : ETAPAS.length}
        orientation={estreita ? 'vertical' : 'horizontal'}
        alternativeLabel={!estreita}
      >
        {ETAPAS.map((etapa) => {
          const horario = horarios[etapa]
          const registrado = dia[etapa] !== undefined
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
                  {registrado ? 'Registrado' : horario === undefined ? 'A registrar' : 'Previsto'}
                </Typography>
              </StepLabel>
            </Step>
          )
        })}
      </Stepper>
    </Cartao>
  )
}
