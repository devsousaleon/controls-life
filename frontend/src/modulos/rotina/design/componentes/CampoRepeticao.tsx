import { Box, FormHelperText, Typography } from '@mui/material'
import { CampoBloco } from '../../../../compartilhado/design/janela/CampoBloco'
import { Calendario } from '../../../../compartilhado/design/janela/Calendario'
import { Opcoes } from '../../../../compartilhado/design/janela/Opcoes'
import { diaDaSemana } from '../../../../compartilhado/funcionalidades/tempo'
import { DIAS_SEMANA } from '../../funcionalidades/textos'
import type { ErrosTarefa, FormaDeRepetir, FormularioTarefa } from '../../validacao/validarTarefa'

const FORMAS: { valor: FormaDeRepetir; nome: string }[] = [
  { valor: 'nunca', nome: 'Não repetir' },
  { valor: 'semanal', nome: 'Dias da semana' },
  { valor: 'mensal', nome: 'Todo mês' },
  { valor: 'intervalo', nome: 'A cada alguns dias' },
]

const ATALHOS = [
  { nome: 'Todos os dias', dias: [0, 1, 2, 3, 4, 5, 6] },
  { nome: 'Dias úteis', dias: [1, 2, 3, 4, 5] },
]

interface Props {
  form: FormularioTarefa
  erros: ErrosTarefa
  aoMudar: (mudanca: Partial<FormularioTarefa>) => void
}

/** Se e como a tarefa se repete, e até quando. */
export function CampoRepeticao({ form, erros, aoMudar }: Props) {
  const { repetir, diasSemana, ultimoDia } = form
  const chave = (dias: number[]) => [...dias].sort().join()

  function escolherForma(forma: FormaDeRepetir) {
    const semDias = forma === 'semanal' && diasSemana.length === 0
    aoMudar({ repetir: forma, ...(semDias && { diasSemana: [diaDaSemana(form.data)] }) })
  }

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      <Opcoes rotulo="Repetir" opcoes={FORMAS} valor={repetir} aoEscolher={escolherForma} />
      {repetir === 'semanal' && (
        <>
          <Opcoes
            rotulo="Dias em que se repete"
            opcoes={DIAS_SEMANA.map(({ dia, curto }) => ({ valor: dia, nome: curto }))}
            valor={diasSemana}
            aoEscolher={(dia) =>
              aoMudar({
                diasSemana: diasSemana.includes(dia) ? diasSemana.filter((d) => d !== dia) : [...diasSemana, dia],
              })
            }
          />
          <Opcoes
            rotulo="Conjuntos de dias"
            opcoes={ATALHOS.map(({ nome, dias }) => ({ valor: chave(dias), nome }))}
            valor={chave(diasSemana)}
            aoEscolher={(escolhida) => aoMudar({ diasSemana: escolhida.split(',').map(Number) })}
          />
          {erros.repetir && <FormHelperText error>{erros.repetir}</FormHelperText>}
        </>
      )}
      {repetir === 'mensal' && (
        <CampoBloco
          rotulo="Dia do mês"
          valor={form.diaDoMes}
          erro={erros.repetir}
          ajuda="Em meses mais curtos, vale o último dia."
          entrada={{ inputMode: 'numeric', onChange: (e) => aoMudar({ diaDoMes: e.target.value }) }}
        />
      )}
      {repetir === 'intervalo' && (
        <CampoBloco
          rotulo="Intervalo em dias"
          valor={form.intervalo}
          erro={erros.repetir}
          ajuda="Com 2, acontece dia sim, dia não."
          entrada={{ inputMode: 'numeric', onChange: (e) => aoMudar({ intervalo: e.target.value }) }}
        />
      )}
      {repetir !== 'nunca' && (
        <Box sx={{ display: 'grid', gap: 1 }}>
          <Typography variant="body2" color="textSecondary">
            Até quando
          </Typography>
          <Opcoes
            rotulo="Até quando"
            opcoes={[
              { valor: 'sempre', nome: 'Sem fim' },
              { valor: 'dia', nome: 'Até um dia' },
            ]}
            valor={ultimoDia ? 'dia' : 'sempre'}
            aoEscolher={(fim) => aoMudar({ ultimoDia: fim === 'dia' ? ultimoDia || form.data : '' })}
          />
          {ultimoDia && (
            <Calendario valor={ultimoDia} minimo={form.data} aoEscolher={(dia) => aoMudar({ ultimoDia: dia })} />
          )}
          {erros.ultimoDia && <FormHelperText error>{erros.ultimoDia}</FormHelperText>}
        </Box>
      )}
    </Box>
  )
}
