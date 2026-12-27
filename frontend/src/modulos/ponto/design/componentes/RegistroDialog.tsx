import { useState } from 'react'
import { Box, IconButton, TextField, Typography } from '@mui/material'
import {
  IconeCafe,
  IconeCalendario,
  IconeLixeira,
  IconeLua,
  IconeNotas,
  IconePeriodo,
} from '../../../../compartilhado/design/icones'
import { Calendario } from '../../../../compartilhado/design/janela/Calendario'
import { CampoHorario } from '../../../../compartilhado/design/janela/CampoHorario'
import { Etiquetas } from '../../../../compartilhado/design/janela/Etiquetas'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { Opcoes } from '../../../../compartilhado/design/janela/Opcoes'
import {
  dataDaChave,
  formatarData,
  formatarDuracao,
  formatarHorario,
  nomeDoDia,
  somarDias,
} from '../../../../compartilhado/funcionalidades/tempo'
import { useAgora } from '../../../../compartilhado/funcionalidades/useAgora'
import { minutosTrabalhados } from '../../dominio/jornada'
import { ETAPAS, TIPOS_DE_DIA, type DiaDePonto, type Etapa } from '../../dominio/tipos'
import { salvarDia, salvarPeriodo } from '../../funcionalidades/acoes'
import { NOMES, NOMES_DOS_TIPOS } from '../../funcionalidades/textos'
import { usePonto } from '../../funcionalidades/usePonto'
import { validarDia, type ErrosDia, type FormularioDia } from '../../validacao/validarDia'
import { LinhaDoDia } from './LinhaDoDia'

/** Nomes que cabem nos blocos. O nome completo vai para leitores de tela e para os erros. */
const CURTOS: Record<Etapa, string> = { entrada: 'Entrada', almoco: 'Almoço', volta: 'Volta', saida: 'Saída' }

/** Limite de um período marcado de uma vez. */
const MAXIMO_DE_DIAS = 366

function preencher(data: string, dia: DiaDePonto = {}): FormularioDia {
  const texto = (minutos?: number) => (minutos === undefined ? '' : formatarHorario(minutos))
  return {
    data,
    tipo: dia.tipo ?? 'trabalho',
    horarios: {
      entrada: texto(dia.entrada),
      almoco: texto(dia.almoco),
      volta: texto(dia.volta),
      saida: texto(dia.saida),
    },
    pausas: (dia.pausas ?? []).map((p) => ({ inicio: texto(p.inicio), fim: texto(p.fim) })),
    viraNoite: ETAPAS.some((e) => (dia[e] ?? 0) >= 24 * 60),
    observacao: dia.observacao ?? '',
  }
}

interface Props {
  dataInicial: string
  /** Permite escolher o dia, para lançar um registro esquecido. */
  escolherData?: boolean
  aoFechar: () => void
}

/** Formulário para informar ou corrigir um dia: tipo, horários, pausas e observação. */
export function RegistroDialog({ dataInicial, escolherData = false, aoFechar }: Props) {
  const { dias } = usePonto()
  const agora = useAgora()
  const [form, setForm] = useState(() => preencher(dataInicial, dias[dataInicial]))
  const [ate, setAte] = useState(dataInicial)
  const [erros, setErros] = useState<ErrosDia>({})
  const [aberta, setAberta] = useState<string | null>(null)
  const { data, tipo, horarios, pausas, viraNoite } = form

  const resultado = validarDia(form, agora, dias[data])
  const temHorario = ETAPAS.some((e) => horarios[e] !== '')
  const permitePeriodo = tipo !== 'trabalho' && !(temHorario && tipo !== 'falta')

  function mudar(mudanca: Partial<FormularioDia>) {
    setForm((atual) => ({ ...atual, ...mudanca }))
    setErros({})
  }

  function mudarData(nova: string) {
    setForm(preencher(nova, dias[nova]))
    setAte(nova)
    setErros({})
  }

  const mudarHorario = (etapa: Etapa, valor: string) =>
    mudar({ horarios: { ...horarios, [etapa]: valor } })
  const mudarPausa = (indice: number, mudanca: Partial<FormularioDia['pausas'][number]>) =>
    mudar({ pausas: pausas.map((p, i) => (i === indice ? { ...p, ...mudanca } : p)) })

  function enviar() {
    if (!resultado.ok) {
      setErros(resultado.erros)
      return
    }
    if (!permitePeriodo || ate === data) {
      if (salvarDia(data, resultado.dia)) aoFechar()
      return
    }
    if (ate < data || ate > somarDias(data, MAXIMO_DE_DIAS)) {
      setErros({ data: 'O último dia precisa ser depois do primeiro, em até um ano.' })
    } else if (tipo === 'falta' && ate > agora.dia) {
      setErros({ data: 'Uma falta não pode ser em um dia que ainda não chegou.' })
    } else if (salvarPeriodo(data, ate, resultado.dia)) aoFechar()
  }

  const mensagens = [
    ...ETAPAS.flatMap((etapa) => (erros[etapa] ? [`${NOMES[etapa]}: ${erros[etapa]}`] : [])),
    ...(erros.pausas ? [erros.pausas] : []),
  ]

  return (
    <Janela
      titulo={dias[data] ? 'Corrigir dia' : 'Informar dia'}
      acao={permitePeriodo && ate > data ? 'Salvar período' : 'Salvar dia'}
      nota={
        resultado.ok && resultado.dia.saida !== undefined && (
          <>
            Total: <strong>{formatarDuracao(minutosTrabalhados(resultado.dia))}</strong>
          </>
        )
      }
      aoFechar={aoFechar}
      aoEnviar={enviar}
      aoExcluir={
        dias[data] &&
        (() => {
          if (salvarDia(data, null)) aoFechar()
        })
      }
    >
      <Typography variant="h1" component="p" sx={{ fontSize: '1.375rem' }}>
        {formatarData(dataDaChave(data), { weekday: 'long', day: 'numeric', month: 'long' })}
      </Typography>
      <Opcoes
        rotulo="Tipo do dia"
        opcoes={TIPOS_DE_DIA.map((t) => ({ valor: t, nome: NOMES_DOS_TIPOS[t] }))}
        valor={tipo}
        aoEscolher={(novo) => mudar({ tipo: novo })}
      />
      {tipo !== 'trabalho' && (
        <Typography variant="body2" color="textSecondary">
          {tipo === 'falta'
            ? 'A meta do dia é descontada do seu saldo.'
            : 'Não desconta do saldo. Preencha os horários só se você trabalhou.'}
        </Typography>
      )}
      {tipo !== 'falta' && (
        <Box sx={{ display: 'grid', gap: 1 }}>
          {resultado.ok && <LinhaDoDia dia={resultado.dia} />}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, minmax(0, 1fr))' }, gap: 1 }}>
            {ETAPAS.map((etapa) => (
              <CampoHorario
                key={etapa}
                rotulo={CURTOS[etapa]}
                nome={NOMES[etapa]}
                valor={horarios[etapa]}
                erro={Boolean(erros[etapa])}
                aoMudar={(valor) => mudarHorario(etapa, valor)}
              />
            ))}
          </Box>
          {pausas.map((pausa, i) => (
            <Box key={i} sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 1, alignItems: 'center' }}>
              <CampoHorario
                autoFocus={pausa.inicio === '' && i === pausas.length - 1}
                rotulo="Início da pausa"
                valor={pausa.inicio}
                erro={Boolean(erros.pausas)}
                aoMudar={(inicio) => mudarPausa(i, { inicio })}
              />
              <CampoHorario
                rotulo="Fim da pausa"
                valor={pausa.fim}
                erro={Boolean(erros.pausas)}
                aoMudar={(fim) => mudarPausa(i, { fim })}
              />
              <IconButton
                aria-label={`Remover pausa ${i + 1}`}
                onClick={() => mudar({ pausas: pausas.filter((_, j) => j !== i) })}
              >
                <IconeLixeira fontSize="small" />
              </IconButton>
            </Box>
          ))}
          {mensagens.map((mensagem) => (
            <Typography key={mensagem} role="alert" variant="body2" color="error">
              {mensagem}
            </Typography>
          ))}
          {tipo === 'trabalho' && (
            <Typography variant="body2" color="textSecondary">
              Em um dia sem almoço, deixe Almoço e Volta em branco.
            </Typography>
          )}
        </Box>
      )}
      {erros.data && (
        <Typography role="alert" variant="body2" color="error">
          {erros.data}
        </Typography>
      )}
      <Etiquetas
        aberta={aberta}
        aoAbrir={setAberta}
        itens={[
          ...(escolherData
            ? [
                {
                  id: 'dia',
                  icone: <IconeCalendario />,
                  texto: nomeDoDia(data, agora.dia),
                  marcada: true,
                  painel: (
                    <Calendario
                      valor={data}
                      aoEscolher={(dia) => {
                        mudarData(dia)
                        setAberta(null)
                      }}
                    />
                  ),
                },
              ]
            : []),
          ...(permitePeriodo
            ? [
                {
                  id: 'ate',
                  icone: <IconePeriodo />,
                  texto: ate > data ? `Até ${nomeDoDia(ate, agora.dia)}` : 'Vários dias',
                  marcada: ate > data,
                  painel: (
                    <Calendario
                      valor={ate}
                      minimo={data}
                      aoEscolher={(dia) => {
                        setAte(dia)
                        setErros({})
                        setAberta(null)
                      }}
                    />
                  ),
                },
              ]
            : []),
          ...(tipo === 'falta'
            ? []
            : [
                {
                  id: 'pausa',
                  icone: <IconeCafe />,
                  texto: 'Adicionar pausa',
                  aoAlternar: () => mudar({ pausas: [...pausas, { inicio: '', fim: '' }] }),
                },
                {
                  id: 'noite',
                  icone: <IconeLua />,
                  texto: 'Passa da meia-noite',
                  marcada: viraNoite,
                  aoAlternar: () => mudar({ viraNoite: !viraNoite }),
                },
              ]),
          {
            id: 'observacao',
            icone: <IconeNotas />,
            texto: 'Observação',
            marcada: form.observacao.trim() !== '',
            painel: (
              <TextField
                autoFocus
                fullWidth
                size="small"
                label="Observação"
                value={form.observacao}
                onChange={(e) => mudar({ observacao: e.target.value })}
                slotProps={{ htmlInput: { maxLength: 200 } }}
              />
            ),
          },
        ]}
      />
    </Janela>
  )
}
