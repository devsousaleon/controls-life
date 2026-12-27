import { useState } from 'react'
import { Box, TextField, Typography } from '@mui/material'
import {
  IconeCalendario,
  IconeCategorias,
  IconeMover,
  IconeNotas,
  IconeRepetir,
} from '../../../../compartilhado/design/icones'
import { Calendario } from '../../../../compartilhado/design/janela/Calendario'
import { CampoDestaque } from '../../../../compartilhado/design/janela/CampoDestaque'
import { Etiquetas } from '../../../../compartilhado/design/janela/Etiquetas'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { Opcoes } from '../../../../compartilhado/design/janela/Opcoes'
import { nomeDoDia, somarDias } from '../../../../compartilhado/funcionalidades/tempo'
import { formatarDecimal, lerDinheiro } from '../../dominio/dinheiro'
import { efeitoNoCaixa, saldosAtuais } from '../../dominio/resumo'
import { TIPOS, type Lancamento, type TipoLancamento } from '../../dominio/tipos'
import { criarLancamento, editarLancamento, excluirLancamento } from '../../funcionalidades/acoes'
import { ACOES_TIPO, EXPLICACOES, NOMES_TIPO, PERGUNTAS } from '../../funcionalidades/textos'
import { useFinancas } from '../../funcionalidades/useFinancas'
import { useReais } from '../../funcionalidades/useReais'
import {
  validarLancamento,
  type ErrosLancamento,
  type FormularioLancamento,
} from '../../validacao/validarLancamento'

interface Props {
  hoje: string
  /** Data sugerida para um lançamento novo. */
  dataInicial: string
  /** Sem lançamento, abre para criar. */
  lancamento?: Lancamento
  aoFechar: () => void
}

export function LancamentoDialog({ hoje, dataInicial, lancamento, aoFechar }: Props) {
  const livro = useFinancas()
  const reais = useReais()
  /** Um backup pode trazer uma categoria que não está na lista; ela continua valendo. */
  const categoriasDe = (tipo: TipoLancamento) => [
    ...new Set([...livro.categorias[tipo], ...(lancamento?.tipo === tipo ? [lancamento.categoria] : [])]),
  ]
  const ehFixo = livro.fixos.some((f) => f.id === lancamento?.fixoId)
  const [mensal, setMensal] = useState(false)
  // A categoria é obrigatória, então um lançamento novo já começa com ela aberta.
  const [aberta, setAberta] = useState<string | null>(lancamento ? null : 'categoria')
  const [erros, setErros] = useState<ErrosLancamento>({})
  const [form, setForm] = useState<FormularioLancamento>({
    tipo: lancamento?.tipo ?? 'gasto',
    nome: lancamento?.nome ?? '',
    valor: lancamento ? formatarDecimal(lancamento.valor) : '',
    categoria: lancamento?.categoria ?? '',
    data: lancamento?.data ?? dataInicial,
    observacao: lancamento?.observacao ?? '',
  })

  const valor = lerDinheiro(form.valor)
  const caixaAtual = saldosAtuais(livro).caixa
  const caixaSemEste =
    caixaAtual - (lancamento ? efeitoNoCaixa(lancamento) : 0)
  const caixaDepois = valor ? caixaSemEste + efeitoNoCaixa({ tipo: form.tipo, valor }) : null

  function mudar(mudanca: Partial<FormularioLancamento>) {
    setForm((atual) => ({ ...atual, ...mudanca }))
    setErros({})
  }

  function mudarTipo(tipo: TipoLancamento) {
    mudar({ tipo, categoria: categoriasDe(tipo).includes(form.categoria) ? form.categoria : '' })
  }

  function enviar() {
    const resultado = validarLancamento(form, hoje, categoriasDe(form.tipo))
    if (!resultado.ok) {
      const { erros } = resultado
      setErros(erros)
      const comErro = (['categoria', 'data', 'observacao'] as const).find((id) => erros[id])
      if (comErro) setAberta(comErro)
      return
    }
    const salvou = lancamento
      ? editarLancamento(lancamento.id, resultado.campos, mensal, hoje)
      : criarLancamento(resultado.campos, mensal, hoje)
    if (salvou) aoFechar()
  }

  return (
    <Janela
      titulo={lancamento ? 'Editar lançamento' : 'Novo lançamento'}
      acao={lancamento ? 'Salvar' : ACOES_TIPO[form.tipo]}
      nota={!lancamento && 'Enter salva'}
      aoFechar={aoFechar}
      aoEnviar={enviar}
      aoExcluir={
        lancamento &&
        (() => {
          if (excluirLancamento(lancamento.id)) aoFechar()
        })
      }
    >
      <Opcoes
        rotulo="Tipo de lançamento"
        opcoes={TIPOS.map((tipo) => ({ valor: tipo, nome: NOMES_TIPO[tipo] }))}
        valor={form.tipo}
        aoEscolher={mudarTipo}
      />
      {EXPLICACOES[form.tipo] && (
        <Typography variant="body2" color="textSecondary">
          {EXPLICACOES[form.tipo]}
        </Typography>
      )}
      <div>
        <CampoDestaque
          autoFocus
          dinheiro
          rotulo="Valor em reais"
          valor={form.valor}
          erro={erros.valor}
          aoMudar={(novo) => mudar({ valor: novo })}
        />
        <CampoDestaque
          menor
          rotulo={PERGUNTAS[form.tipo]}
          valor={form.nome}
          erro={erros.nome}
          aoMudar={(nome) => mudar({ nome })}
        />
      </div>
      <Etiquetas
        aberta={aberta}
        aoAbrir={setAberta}
        itens={[
          {
            id: 'categoria',
            icone: <IconeCategorias />,
            texto: form.categoria || 'Categoria',
            marcada: form.categoria !== '',
            erro: erros.categoria,
            painel: (
              <Opcoes
                rotulo="Categoria"
                opcoes={categoriasDe(form.tipo).map((categoria) => ({ valor: categoria, nome: categoria }))}
                valor={form.categoria}
                aoEscolher={(categoria) => {
                  mudar({ categoria })
                  setAberta(null)
                }}
              />
            ),
          },
          {
            id: 'data',
            icone: <IconeCalendario />,
            texto: nomeDoDia(form.data, hoje),
            marcada: true,
            erro: erros.data,
            painel: (
              <Calendario
                valor={form.data}
                maximo={hoje}
                atalhos={[
                  { nome: 'Hoje', dia: hoje },
                  { nome: 'Ontem', dia: somarDias(hoje, -1) },
                ]}
                aoEscolher={(data) => {
                  mudar({ data })
                  setAberta(null)
                }}
              />
            ),
          },
          {
            id: 'mensal',
            icone: <IconeRepetir />,
            texto: ehFixo ? 'Usar também nos próximos meses' : 'Repetir todo mês',
            marcada: mensal,
            aoAlternar: () => setMensal(!mensal),
          },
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
                error={Boolean(erros.observacao)}
                helperText={erros.observacao}
                onChange={(e) => mudar({ observacao: e.target.value })}
              />
            ),
          },
        ]}
      />
      {caixaDepois !== null && !mensal && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            px: 1.5,
            py: 1.25,
            borderRadius: '12px',
            bgcolor: 'action.hover',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <Typography variant="body2" color="textSecondary">
            Em caixa depois
          </Typography>
          <Typography component="div" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            {reais(caixaAtual)}
            <IconeMover fontSize="small" sx={{ color: 'text.secondary' }} />
            <strong>{reais(caixaDepois)}</strong>
          </Typography>
        </Box>
      )}
    </Janela>
  )
}
