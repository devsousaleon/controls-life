import { useState } from 'react'
import { Box, TextField, Typography } from '@mui/material'
import {
  IconeCalendario,
  IconeCategorias,
  IconeMover,
  IconeNotas,
  IconePilha,
  IconeRepetir,
} from '../../../../compartilhado/design/icones'
import { Calendario } from '../../../../compartilhado/design/janela/Calendario'
import { CampoDestaque } from '../../../../compartilhado/design/janela/CampoDestaque'
import { Etiquetas } from '../../../../compartilhado/design/janela/Etiquetas'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { Opcoes } from '../../../../compartilhado/design/janela/Opcoes'
import { nomeDoDia, somarDias } from '../../../../compartilhado/funcionalidades/tempo'
import { formatarDecimal, lerDinheiro } from '../../dominio/dinheiro'
import { dividir } from '../../dominio/livro'
import { ateODia, faturaEmAberto, saldosAtuais } from '../../dominio/resumo'
import {
  CATEGORIA_RESERVA,
  PAGAMENTOS,
  pagamentoValido,
  TIPOS,
  type Lancamento,
  type TipoLancamento,
} from '../../dominio/tipos'
import { criarLancamento, editarLancamento, excluirLancamento } from '../../funcionalidades/acoes'
import {
  ACOES_TIPO,
  EXPLICACOES,
  EXPLICACOES_PAGAMENTO,
  NOMES_PAGAMENTO,
  NOMES_TIPO,
  PERGUNTAS,
} from '../../funcionalidades/textos'
import { useFinancas } from '../../funcionalidades/useFinancas'
import { useReais } from '../../funcionalidades/useReais'
import {
  validarLancamento,
  type ErrosLancamento,
  type FormularioLancamento,
} from '../../validacao/validarLancamento'

/** Descrição sugerida para o pagamento da fatura. */
const NOME_DA_FATURA = 'Fatura do cartão'

const PARCELAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, 24]

interface Props {
  hoje: string
  /** Data sugerida para um lançamento novo. */
  dataInicial: string
  /** Sem lançamento, abre para criar. */
  lancamento?: Lancamento
  /** Abre para registrar o pagamento da fatura, já com este valor. */
  faturaAPagar?: number
  aoFechar: () => void
}

export function LancamentoDialog({ hoje, dataInicial, lancamento, faturaAPagar, aoFechar }: Props) {
  const livro = useFinancas()
  const reais = useReais()
  /** Um backup pode trazer uma categoria que não está na lista; ela continua valendo. */
  const categoriasDe = (tipo: TipoLancamento) => [
    ...new Set([...livro.categorias[tipo], ...(lancamento?.tipo === tipo ? [lancamento.categoria] : [])]),
  ]
  const ehFixo = livro.fixos.some((f) => f.id === lancamento?.fixoId)
  const parcela = lancamento?.parcela
  /** Uma parcela futura pode ficar na própria data. */
  const maximo = lancamento && lancamento.data > hoje ? lancamento.data : hoje
  const [mensal, setMensal] = useState(false)
  const [parcelas, setParcelas] = useState(1)
  // A categoria é obrigatória, então um lançamento novo já começa com ela aberta.
  const [aberta, setAberta] = useState<string | null>(lancamento || faturaAPagar ? null : 'categoria')
  const [erros, setErros] = useState<ErrosLancamento>({})
  const [form, setForm] = useState<FormularioLancamento>({
    tipo: lancamento?.tipo ?? (faturaAPagar ? 'fatura' : 'gasto'),
    pagamento: lancamento?.pagamento ?? 'conta',
    nome: lancamento?.nome ?? (faturaAPagar ? NOME_DA_FATURA : ''),
    valor: lancamento ? formatarDecimal(lancamento.valor) : faturaAPagar ? formatarDecimal(faturaAPagar) : '',
    categoria: lancamento?.categoria ?? (faturaAPagar ? CATEGORIA_RESERVA : ''),
    data: lancamento?.data ?? dataInicial,
    observacao: lancamento?.observacao ?? '',
  })

  const valor = lerDinheiro(form.valor)
  const pagamento = pagamentoValido(form.tipo, form.pagamento)
  const podeParcelar = !lancamento && form.tipo === 'gasto' && pagamento === 'cartao'
  const emParcelas = podeParcelar && valor && parcelas > 1 ? dividir(valor, parcelas) : null
  // Um ganho no cartão é um estorno e só vem da importação; ao criar, a escolha não aparece.
  const ehEstorno = lancamento?.tipo === 'ganho' && lancamento.pagamento === 'cartao'
  const escolhePagamento = (tipo: TipoLancamento) => tipo === 'gasto' || (tipo === 'ganho' && ehEstorno)

  /** O que muda no caixa e na fatura ao salvar. */
  function mudancas() {
    if (!valor) return []
    const depois = [
      ...livro.lancamentos.filter((l) => l.id !== lancamento?.id),
      { id: '', fixoId: null, ...form, pagamento, valor: emParcelas?.[0] ?? valor },
    ]
    const fatura = (lancamentos: Lancamento[]) => faturaEmAberto(ateODia(lancamentos, hoje))
    return [
      {
        nome: 'Em caixa depois',
        de: saldosAtuais(livro).caixa,
        para: saldosAtuais({ ...livro, lancamentos: depois }).caixa,
      },
      { nome: 'Fatura em aberto depois', de: fatura(livro.lancamentos), para: fatura(depois) },
    ].filter(({ de, para }) => de !== para)
  }

  const escondidas = new Set([
    ...(form.tipo === 'fatura' ? ['categoria'] : []),
    ...(podeParcelar ? [] : ['parcelas']),
    ...(parcela || emParcelas ? ['mensal'] : []),
  ])

  function mudar(mudanca: Partial<FormularioLancamento>) {
    setForm((atual) => ({ ...atual, ...mudanca }))
    setErros({})
  }

  function mudarTipo(tipo: TipoLancamento) {
    const ehFatura = tipo === 'fatura'
    const mantem = categoriasDe(tipo).includes(form.categoria) && form.tipo !== 'fatura'
    mudar({
      tipo,
      pagamento: escolhePagamento(tipo) ? form.pagamento : 'conta',
      categoria: ehFatura ? CATEGORIA_RESERVA : mantem ? form.categoria : '',
      nome: ehFatura ? form.nome || NOME_DA_FATURA : form.nome === NOME_DA_FATURA ? '' : form.nome,
    })
    if (ehFatura && aberta === 'categoria') setAberta(null)
  }

  function enviar() {
    const resultado = validarLancamento(form, maximo, categoriasDe(form.tipo))
    if (!resultado.ok) {
      const { erros } = resultado
      setErros(erros)
      const comErro = (['categoria', 'data', 'observacao'] as const).find((id) => erros[id])
      if (comErro) setAberta(comErro)
      return
    }
    const salvou = lancamento
      ? editarLancamento(lancamento.id, resultado.campos, mensal, hoje)
      : criarLancamento(resultado.campos, mensal, hoje, podeParcelar ? parcelas : 1)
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
      {parcela ? (
        <Typography variant="body2" color="textSecondary">
          Parcela {parcela.numero} de {parcela.total} no cartão. Valor e data mudam só nesta; o resto, na compra
          inteira. Excluir tira todas as parcelas.
        </Typography>
      ) : (
        <Opcoes
          rotulo="Tipo de lançamento"
          opcoes={TIPOS.map((tipo) => ({ valor: tipo, nome: NOMES_TIPO[tipo] }))}
          valor={form.tipo}
          aoEscolher={mudarTipo}
        />
      )}
      {EXPLICACOES[form.tipo] && (
        <Typography variant="body2" color="textSecondary">
          {EXPLICACOES[form.tipo]}
        </Typography>
      )}
      {!parcela && escolhePagamento(form.tipo) && (
        <Box sx={{ display: 'grid', gap: 0.75 }}>
          <Opcoes
            rotulo="Forma de pagamento"
            opcoes={PAGAMENTOS.map((id) => ({ valor: id, nome: NOMES_PAGAMENTO[id] }))}
            valor={form.pagamento}
            aoEscolher={(novo) => mudar({ pagamento: novo })}
          />
          {form.tipo === 'gasto' && (
            <Typography variant="body2" color="textSecondary">
              {EXPLICACOES_PAGAMENTO[form.pagamento]}
            </Typography>
          )}
        </Box>
      )}
      <div>
        <CampoDestaque
          autoFocus
          dinheiro
          rotulo={emParcelas ? 'Valor total em reais' : 'Valor em reais'}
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
                maximo={maximo}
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
            id: 'parcelas',
            icone: <IconePilha />,
            texto: parcelas > 1 ? `Em ${parcelas}x` : 'Parcelar',
            marcada: parcelas > 1,
            painel: (
              <Opcoes
                rotulo="Número de parcelas"
                opcoes={PARCELAS.map((n) => ({ valor: n, nome: n === 1 ? 'À vista' : `${n}x` }))}
                valor={parcelas}
                aoEscolher={(n) => {
                  setParcelas(n)
                  if (n > 1) setMensal(false)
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
        ].filter(({ id }) => !escondidas.has(id))}
      />
      {emParcelas && (
        <Typography variant="body2" color="textSecondary">
          {emParcelas[0] === emParcelas[1]
            ? `${parcelas} parcelas de ${reais(emParcelas[0]!)}, uma por mês a partir desta data.`
            : `Uma parcela de ${reais(emParcelas[0]!)} e ${parcelas - 1} de ${reais(emParcelas[1]!)}, uma por mês a partir desta data.`}
        </Typography>
      )}
      {!mensal && mudancas().map(({ nome, de, para }) => (
        <Box
          key={nome}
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
            {nome}
          </Typography>
          <Typography component="div" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            {reais(de)}
            <IconeMover fontSize="small" sx={{ color: 'text.secondary' }} />
            <strong>{reais(para)}</strong>
          </Typography>
        </Box>
      ))}
    </Janela>
  )
}
