import { useState } from 'react'
import { Alert, Box, Switch, Typography } from '@mui/material'
import { CampoData } from '../../../../compartilhado/design/CampoData'
import { CampoBloco } from '../../../../compartilhado/design/janela/CampoBloco'
import { CampoHorario } from '../../../../compartilhado/design/janela/CampoHorario'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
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
const COLUNAS = 'minmax(6.75rem, 1.6fr) repeat(3, minmax(0, 1fr))'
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

  function enviar() {
    if (!resultado.ok) setErro(resultado.erro)
    else if (salvarJornada(resultado.jornada)) aoFechar()
  }

  return (
    <Janela
      titulo="Minha jornada"
      largura="sm"
      acao="Salvar jornada"
      nota={
        resultado.ok && (
          <>
            Por semana: <strong>{formatarDuracao(minutosDaSemana(resultado.jornada.semana))}</strong>
          </>
        )
      }
      aoFechar={aoFechar}
      aoEnviar={enviar}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, pt: 1 }}>
        <CampoData label="Vale a partir de" valor={desde} aoMudar={setDesde} />
        <Typography variant="body2" color="textSecondary" sx={{ flex: '1 1 14rem' }}>
          Os dias anteriores mantêm a jornada e o saldo que tinham.
        </Typography>
      </Box>
      <Box sx={{ display: 'grid', gap: 0.75 }}>
        <Box aria-hidden sx={{ display: 'grid', gridTemplateColumns: COLUNAS, gap: 0.75, color: 'text.secondary', fontSize: '0.8125rem' }}>
          <span />
          {CAMPOS.map(({ id, nome }) => (
            <Box key={id} component="span" sx={{ pl: 1 }}>
              {nome}
            </Box>
          ))}
        </Box>
        {ORDEM.map((dia) => {
          const plano = planos[dia]!
          return (
            <Box key={dia} sx={{ display: 'grid', gridTemplateColumns: COLUNAS, alignItems: 'center', gap: 0.75, minHeight: 40 }}>
              <Box component="label" sx={{ display: 'flex', alignItems: 'center', ml: -1 }}>
                <Switch size="small" sx={{ mx: 0.5 }} checked={plano.ativo} onChange={(_, ativo) => mudar(dia, { ativo })} />
                {DIAS[dia]}
              </Box>
              {plano.ativo ? (
                CAMPOS.map(({ id, nome, horario }) => {
                  const campo = {
                    semRotulo: true,
                    rotulo: nome,
                    nome: `${nome}, ${DIAS[dia]!.toLowerCase()}`,
                    valor: plano[id],
                  }
                  return horario ? (
                    <CampoHorario key={id} {...campo} aoMudar={(valor) => mudar(dia, { [id]: valor })} />
                  ) : (
                    <CampoBloco
                      key={id}
                      {...campo}
                      entrada={{
                        onFocus: (e) => e.target.select(),
                        onChange: (e) => mudar(dia, { [id]: e.target.value }),
                      }}
                    />
                  )
                })
              ) : (
                <Typography color="textSecondary" sx={{ pl: 1 }}>
                  Folga
                </Typography>
              )}
            </Box>
          )
        })}
      </Box>
      <Typography variant="body2" color="textSecondary">
        Em um dia sem almoço, use 0h.
      </Typography>
      {jornadas.length > 1 && (
        <Typography variant="body2" color="textSecondary">
          Jornadas salvas:{' '}
          {jornadas.map((j) => `${emTexto(j.desde)}, ${formatarDuracao(minutosDaSemana(j.semana))}`).join(' · ')}. Salvar
          substitui as que começam a partir da data escolhida.
        </Typography>
      )}
      {erro && <Alert severity="error">{erro}</Alert>}
    </Janela>
  )
}
