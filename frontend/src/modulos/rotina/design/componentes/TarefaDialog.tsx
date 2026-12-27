import { useState } from 'react'
import { Box, FormControlLabel, Switch, TextField, Typography } from '@mui/material'
import {
  IconeCalendario,
  IconeCategorias,
  IconeLista,
  IconeNotas,
  IconePilha,
  IconeRelogio,
  IconeRepetir,
} from '../../../../compartilhado/design/icones'
import { Calendario } from '../../../../compartilhado/design/janela/Calendario'
import { CampoDestaque } from '../../../../compartilhado/design/janela/CampoDestaque'
import { CampoHorario } from '../../../../compartilhado/design/janela/CampoHorario'
import { Etiqueta } from '../../../../compartilhado/design/janela/Etiqueta'
import { Etiquetas, type ItemEtiqueta } from '../../../../compartilhado/design/janela/Etiquetas'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { Opcoes } from '../../../../compartilhado/design/janela/Opcoes'
import {
  dataDaChave,
  formatarData,
  formatarHorario,
  nomeDoDia,
  semanaDoDia,
  somarDias,
} from '../../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../../compartilhado/funcionalidades/useAgora'
import { repete, type Ocorrencia } from '../../dominio/agenda'
import type { Escopo } from '../../dominio/tipos'
import { criarTarefa, editarTarefa, excluirTarefa } from '../../funcionalidades/acoes'
import { CORES, horarioDaTarefa, textoDaRepeticao } from '../../funcionalidades/textos'
import { useRotina } from '../../funcionalidades/useRotina'
import {
  validarTarefa,
  type ErrosTarefa,
  type FormularioTarefa,
} from '../../validacao/validarTarefa'
import { CampoRepeticao } from './CampoRepeticao'
import { CampoSubtarefas } from './CampoSubtarefas'

const texto = (minutos: number | null) => (minutos === null ? '' : formatarHorario(minutos))

/** Abre para criar em um dia ou para editar uma tarefa existente. */
export type AberturaTarefa = { data: string; ocorrencia?: Ocorrencia; rotinaId?: string }

interface Props extends AberturaTarefa {
  aoFechar: () => void
}

function preencher({ data, ocorrencia, rotinaId }: AberturaTarefa): FormularioTarefa {
  const tarefa = ocorrencia?.tarefa
  const cadencia = tarefa?.cadencia ?? null
  return {
    nome: tarefa?.nome ?? '',
    data,
    inicio: texto(tarefa?.inicio ?? null),
    fim: texto(tarefa?.fim ?? null),
    repetir: cadencia?.tipo ?? (tarefa?.diasSemana.length ? 'semanal' : 'nunca'),
    diasSemana: tarefa?.diasSemana ?? [],
    diaDoMes: String(cadencia?.tipo === 'mensal' ? cadencia.dia : Number(data.slice(8))),
    intervalo: String(cadencia?.tipo === 'intervalo' ? cadencia.dias : 2),
    ultimoDia: tarefa?.ate ? somarDias(tarefa.ate, -1) : '',
    categoriaId: tarefa?.categoriaId ?? null,
    rotinaId: tarefa?.rotinaId ?? rotinaId ?? null,
    lembrar: tarefa?.lembrar ?? true,
    notas: tarefa?.notas ?? '',
    subtarefas: tarefa?.subtarefas ?? [],
  }
}

export function TarefaDialog({ aoFechar, ...abertura }: Props) {
  const { data, ocorrencia } = abertura
  const hoje = useAgora().dia
  const tarefa = ocorrencia?.tarefa
  const repetia = tarefa !== undefined && repete(tarefa)
  const dados = useRotina()
  const rotinas = dados.rotinas.filter((r) => !r.removida)
  const [escopo, setEscopo] = useState<Escopo>('diante')
  const [erros, setErros] = useState<ErrosTarefa>({})
  const [form, setForm] = useState(() => preencher(abertura))
  const [aberta, setAberta] = useState<string | null>(null)
  const [comSubtarefas, setComSubtarefas] = useState(form.subtarefas.length > 0)
  const [comNotas, setComNotas] = useState(form.notas !== '')
  const soNesteDia = repetia && escopo === 'dia'
  // Só neste dia, a repetição não aparece e não pode impedir de salvar.
  const resultado = validarTarefa(soNesteDia ? { ...form, repetir: 'nunca' } : form)

  function mudar(mudanca: Partial<FormularioTarefa>) {
    setForm((atual) => ({ ...atual, ...mudanca }))
    setErros({})
  }

  function enviar() {
    if (!resultado.ok) {
      const { erros } = resultado
      setErros(erros)
      if (erros.data) setAberta('dia')
      else if (erros.inicio || erros.fim) setAberta('horario')
      else if (erros.repetir || erros.ultimoDia) setAberta('repetir')
      return
    }
    const salvou = tarefa
      ? editarTarefa({ id: tarefa.id, data, escopo }, resultado.campos)
      : criarTarefa(resultado.campos)
    if (salvou) aoFechar()
  }

  // Uma categoria ou rotina removida aparece como nenhuma.
  const categoria = dados.categorias.find((c) => c.id === form.categoriaId)
  const rotina = rotinas.find((r) => r.id === form.rotinaId)
  const repeticao = resultado.ok ? textoDaRepeticao(resultado.campos) : ''
  const proximaSegunda = somarDias(semanaDoDia(hoje)[0]!, 7)
  const horario = form.inicio && (form.fim ? `${form.inicio} às ${form.fim}` : form.inicio)

  const itens: (ItemEtiqueta | false)[] = [
    !repetia && {
      id: 'dia',
      icone: <IconeCalendario />,
      texto: form.repetir === 'nunca' ? nomeDoDia(form.data, hoje) : `A partir de: ${nomeDoDia(form.data, hoje)}`,
      marcada: true,
      erro: erros.data,
      painel: (
        <Calendario
          valor={form.data}
          atalhos={[
            { nome: 'Hoje', dia: hoje },
            { nome: 'Amanhã', dia: somarDias(hoje, 1) },
            ...(proximaSegunda === somarDias(hoje, 1) ? [] : [{ nome: 'Próxima segunda', dia: proximaSegunda }]),
          ]}
          aoEscolher={(dia) => {
            // O dia do mês acompanha a data enquanto não foi escolhido outro.
            const acompanha = Number(form.diaDoMes) === Number(form.data.slice(8))
            mudar({ data: dia, ...(acompanha && { diaDoMes: String(Number(dia.slice(8))) }) })
            setAberta(null)
          }}
        />
      ),
    },
    {
      id: 'horario',
      icone: <IconeRelogio />,
      texto: horario || 'Horário',
      marcada: Boolean(horario),
      erro: aberta === 'horario' ? undefined : (erros.inicio ?? erros.fim),
      painel: (
        <Box sx={{ display: 'grid', gap: 1 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            <CampoHorario
              autoFocus
              rotulo="Início"
              valor={form.inicio}
              erro={erros.inicio}
              aoMudar={(inicio) => mudar({ inicio })}
            />
            <CampoHorario rotulo="Fim" nome="Fim (opcional)" valor={form.fim} erro={erros.fim} aoMudar={(fim) => mudar({ fim })} />
          </Box>
          <FormControlLabel
            label="Lembrar desta tarefa"
            control={<Switch checked={form.lembrar} onChange={(_, lembrar) => mudar({ lembrar })} />}
          />
        </Box>
      ),
    },
    !soNesteDia && {
      id: 'repetir',
      icone: <IconeRepetir />,
      texto: form.repetir === 'nunca' ? 'Repetir' : repeticao || 'Repete',
      marcada: form.repetir !== 'nunca',
      erro: aberta === 'repetir' ? undefined : (erros.repetir ?? erros.ultimoDia),
      painel: <CampoRepeticao form={form} erros={erros} aoMudar={mudar} />,
    },
    {
      id: 'categoria',
      icone: <IconeCategorias />,
      texto: categoria?.nome ?? 'Categoria',
      marcada: Boolean(categoria),
      cor: categoria && CORES[categoria.cor].valor,
      painel: (
        <Opcoes
          rotulo="Categoria"
          opcoes={[
            { valor: null, nome: 'Nenhuma' },
            ...dados.categorias.map(({ id, nome, cor }) => ({
              valor: id,
              nome,
              cor: CORES[cor].valor,
              icone: <Box component="span" sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: CORES[cor].valor }} />,
            })),
          ]}
          valor={categoria?.id ?? null}
          aoEscolher={(categoriaId) => {
            mudar({ categoriaId })
            setAberta(null)
          }}
        />
      ),
    },
    rotinas.length > 0 && {
      id: 'rotina',
      icone: <IconePilha />,
      texto: rotina?.nome ?? 'Rotina',
      marcada: Boolean(rotina),
      painel: (
        <Opcoes
          rotulo="Rotina"
          opcoes={[{ valor: null, nome: 'Nenhuma' }, ...rotinas.map(({ id, nome }) => ({ valor: id, nome }))]}
          valor={rotina?.id ?? null}
          aoEscolher={(rotinaId) => {
            mudar({ rotinaId })
            setAberta(null)
          }}
        />
      ),
    },
  ]

  return (
    <Janela
      titulo={tarefa ? 'Editar tarefa' : 'Nova tarefa'}
      acao={tarefa ? 'Salvar' : 'Criar tarefa'}
      nota={
        resultado.ok && repeticao
          ? [repeticao, resultado.campos.inicio !== null && horarioDaTarefa(resultado.campos)].filter(Boolean).join(' · ')
          : !tarefa && 'Enter salva'
      }
      aoFechar={aoFechar}
      aoEnviar={enviar}
      aoExcluir={
        tarefa &&
        (() => {
          if (excluirTarefa({ id: tarefa.id, data, escopo })) aoFechar()
        })
      }
    >
      <CampoDestaque
        autoFocus
        rotulo="O que você vai fazer?"
        valor={form.nome}
        erro={erros.nome}
        aoMudar={(nome) => mudar({ nome })}
      />
      {repetia && (
        <Box sx={{ display: 'grid', gap: 1 }}>
          <Typography color="textSecondary">
            {formatarData(dataDaChave(data), { weekday: 'long', day: 'numeric', month: 'long' })}. Mudar ou excluir:
          </Typography>
          <Opcoes
            rotulo="Aplicar a mudança ou a exclusão"
            opcoes={[
              { valor: 'diante', nome: 'Deste dia em diante' },
              { valor: 'dia', nome: 'Só neste dia' },
            ]}
            valor={escopo}
            aoEscolher={setEscopo}
          />
        </Box>
      )}
      <Etiquetas itens={itens.filter((item) => item !== false)} aberta={aberta} aoAbrir={setAberta} />
      {comSubtarefas && (
        <CampoSubtarefas subtarefas={form.subtarefas} aoMudar={(subtarefas) => mudar({ subtarefas })} />
      )}
      {comNotas && (
        <TextField
          multiline
          minRows={2}
          maxRows={6}
          label="Notas"
          autoFocus={form.notas === ''}
          value={form.notas}
          error={Boolean(erros.notas)}
          helperText={erros.notas}
          onChange={(e) => mudar({ notas: e.target.value })}
        />
      )}
      {!(comSubtarefas && comNotas) && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
          {!comSubtarefas && (
            <Etiqueta icone={<IconeLista />} onClick={() => setComSubtarefas(true)}>
              Subtarefas
            </Etiqueta>
          )}
          {!comNotas && (
            <Etiqueta icone={<IconeNotas />} onClick={() => setComNotas(true)}>
              Notas
            </Etiqueta>
          )}
        </Box>
      )}
    </Janela>
  )
}
