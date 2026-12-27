import { useState, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Switch,
  TextField,
  Typography,
} from '@mui/material'
import { CampoData } from '../../../../compartilhado/design/CampoData'
import {
  dataDaChave,
  formatarDuracao,
  formatarHorario,
} from '../../../../compartilhado/funcionalidades/tempo'
import { jornadaDoDia, minutosDaSemana } from '../../dominio/jornada'
import { INICIO } from '../../dominio/tipos'
import { salvarJornada } from '../../funcionalidades/acoes'
import { usePonto } from '../../funcionalidades/usePonto'
import { validarJornada, type FormularioPlano } from '../../validacao/validarJornada'

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
/** A semana começa na segunda. */
const ORDEM = [1, 2, 3, 4, 5, 6, 0]
const CAMPOS = [
  { id: 'entrada', nome: 'Entrada', horario: true },
  { id: 'trabalho', nome: 'Trabalho', horario: false },
  { id: 'almoco', nome: 'Almoço', horario: false },
] as const

const emTexto = (data: string) =>
  data === INICIO ? 'Desde o início' : `Desde ${dataDaChave(data).toLocaleDateString('pt-BR')}`

/** Horas de trabalho e almoço de cada dia da semana, com a data em que passam a valer. */
export function JornadaDialog({ hoje, aoFechar }: { hoje: string; aoFechar: () => void }) {
  const { jornadas } = usePonto()
  const [desde, setDesde] = useState(hoje)
  const [erro, setErro] = useState<string | null>(null)
  const [planos, setPlanos] = useState<FormularioPlano[]>(() =>
    jornadaDoDia(jornadas, hoje).semana.map((p) => ({
      ativo: p.ativo,
      entrada: formatarHorario(p.entrada),
      trabalho: formatarDuracao(p.trabalho),
      almoco: formatarDuracao(p.almoco),
    })),
  )

  const resultado = validarJornada(desde, planos)

  function mudar(dia: number, mudanca: Partial<FormularioPlano>) {
    setPlanos((atuais) => atuais.map((p, i) => (i === dia ? { ...p, ...mudanca } : p)))
    setErro(null)
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!resultado.ok) setErro(resultado.erro)
    else if (salvarJornada(resultado.jornada)) aoFechar()
  }

  return (
    <Dialog open onClose={aoFechar} fullWidth maxWidth="sm">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>Minha jornada</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 1.5 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, pt: 1 }}>
            <CampoData label="Vale a partir de" valor={desde} aoMudar={setDesde} />
            <Typography variant="body2" color="textSecondary" sx={{ flex: '1 1 14rem' }}>
              Os dias anteriores mantêm a jornada e o saldo que tinham.
            </Typography>
          </Box>
          {ORDEM.map((dia) => {
            const plano = planos[dia]!
            return (
              <Box
                key={dia}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))', sm: '10rem repeat(3, minmax(0, 1fr))' },
                  alignItems: 'center',
                  gap: 1,
                  minHeight: 44,
                }}
              >
                <Box component="label" sx={{ display: 'flex', alignItems: 'center', gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
                  <Switch checked={plano.ativo} onChange={(_, ativo) => mudar(dia, { ativo })} />
                  {DIAS[dia]}
                </Box>
                {plano.ativo ? (
                  CAMPOS.map(({ id, nome, horario }) => (
                    <TextField
                      key={id}
                      type={horario ? 'time' : 'text'}
                      size="small"
                      label={nome}
                      value={plano[id]}
                      onChange={(e) => mudar(dia, { [id]: e.target.value })}
                      slotProps={{
                        inputLabel: { shrink: true },
                        htmlInput: { 'aria-label': `${nome}, ${DIAS[dia]!.toLowerCase()}` },
                      }}
                    />
                  ))
                ) : (
                  <Typography color="textSecondary">Folga</Typography>
                )}
              </Box>
            )
          })}
          <Typography variant="body2" color="textSecondary">
            Em um dia sem almoço, use 0h.
          </Typography>
          {resultado.ok && (
            <Typography sx={{ fontWeight: 600 }}>
              Total por semana: {formatarDuracao(minutosDaSemana(resultado.jornada.semana))}
            </Typography>
          )}
          {jornadas.length > 1 && (
            <Typography variant="body2" color="textSecondary">
              Jornadas salvas:{' '}
              {jornadas.map((j) => `${emTexto(j.desde)}, ${formatarDuracao(minutosDaSemana(j.semana))}`).join(' · ')}.
              Salvar substitui as que começam a partir da data escolhida.
            </Typography>
          )}
          {erro && <Alert severity="error">{erro}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={aoFechar}>Cancelar</Button>
          <Button type="submit" variant="contained">
            Salvar
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
