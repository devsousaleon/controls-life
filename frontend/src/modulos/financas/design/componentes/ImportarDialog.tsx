import { Fragment, useRef, useState, type DragEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  CircularProgress,
  TextField,
  Typography,
} from '@mui/material'
import { Janela } from '../../../../compartilhado/design/janela/Janela'
import { dataDaChave } from '../../../../compartilhado/funcionalidades/tempo'
import { formatosDoSeletor } from '../../../../compartilhado/infraestrutura/android'
import { formatarReais } from '../../dominio/dinheiro'
import { resumir, valorComSinal } from '../../dominio/resumo'
import { diferencaDoBanco, importar as comImportados } from '../../dominio/livro'
import type { ItemImportacao, Origem, SaldoDoBanco } from '../../dominio/importacao/tipos'
import { pagamentoValido, TIPOS, type TipoLancamento } from '../../dominio/tipos'
import { FORMATOS_ACEITOS, importarItens, lerArquivoDoBanco } from '../../funcionalidades/importarArquivo'
import { NOMES_TIPO } from '../../funcionalidades/textos'
import { useFinancas } from '../../funcionalidades/useFinancas'

const NOMES_ORIGEM: Record<Origem, string> = {
  conta: 'Extrato da conta',
  cartao: 'Fatura do cartão',
}

/** Os itens lidos de um arquivo. */
interface Lote {
  nomeArquivo: string
  origem: Origem
  itens: ItemImportacao[]
  saldo?: SaldoDoBanco
}

type Etapa =
  | { tipo: 'escolher' }
  | { tipo: 'lendo'; nomeArquivo: string; atual: number; total: number }
  | { tipo: 'senha'; arquivo: File; fila: File[]; erro: string }
  | { tipo: 'revisar' }

interface Props {
  hoje: string
  aoFechar: () => void
  /** Recebe o mês ("AAAA-MM") do lançamento mais recente importado. */
  aoImportar: (mes: string) => void
}

/**
 * Importa faturas do cartão e extratos da conta em PDF, CSV ou OFX, um ou vários arquivos de
 * uma vez, com revisão antes de gravar.
 */
export function ImportarDialog({ hoje, aoFechar, aoImportar }: Props) {
  const livro = useFinancas()
  const { categorias } = livro
  const entrada = useRef<HTMLInputElement>(null)
  const [etapa, setEtapa] = useState<Etapa>({ tipo: 'escolher' })
  const [lotes, setLotes] = useState<Lote[]>([])
  /** Arquivos que não puderam ser lidos, com o motivo. */
  const [falhas, setFalhas] = useState<string[]>([])
  const [senha, setSenha] = useState('')
  const [arrastando, setArrastando] = useState(false)
  const [ajustar, setAjustar] = useState(false)

  /**
   * Lê os arquivos um por vez. Cada um é comparado com os anteriores, então a mesma transação
   * em dois arquivos (PDF e OFX do mesmo mês, extratos que se sobrepõem) vem desmarcada no segundo.
   */
  async function processar(fila: File[], lidos: Lote[], erros: string[], senhaDoPrimeiro?: string) {
    const novosLotes = [...lidos]
    const novasFalhas = [...erros]
    for (const [posicao, arquivo] of fila.entries()) {
      setEtapa({ tipo: 'lendo', nomeArquivo: arquivo.name, atual: posicao + 1, total: fila.length })
      const resultado = await lerArquivoDoBanco(arquivo, hoje, {
        senha: posicao === 0 ? senhaDoPrimeiro : undefined,
        doLote: novosLotes.flatMap((lote) => lote.itens),
      })
      if (resultado.ok) {
        novosLotes.push({ nomeArquivo: arquivo.name, ...resultado })
      } else if (resultado.pedirSenha) {
        // Pausa a fila até a pessoa informar a senha ou pular este arquivo.
        setLotes(novosLotes)
        setFalhas(novasFalhas)
        setSenha('')
        setEtapa({ tipo: 'senha', arquivo, fila: fila.slice(posicao + 1), erro: resultado.erro })
        return
      } else {
        novasFalhas.push(`${arquivo.name}: ${resultado.erro}`)
      }
    }
    setLotes(novosLotes)
    setFalhas(novasFalhas)
    setEtapa(novosLotes.length ? { tipo: 'revisar' } : { tipo: 'escolher' })
  }

  const adicionar = (arquivos: FileList | null | undefined) => {
    const lista = [...(arquivos ?? [])]
    if (lista.length) void processar(lista, lotes, [])
  }

  function soltar(evento: DragEvent) {
    evento.preventDefault()
    setArrastando(false)
    adicionar(evento.dataTransfer.files)
  }

  function mudarItem(lote: number, posicao: number, mudanca: (item: ItemImportacao) => ItemImportacao) {
    setLotes((atuais) =>
      atuais.map((l, i) =>
        i === lote ? { ...l, itens: l.itens.map((item, j) => (j === posicao ? mudanca(item) : item)) } : l,
      ),
    )
  }

  const marcarTodos = (incluir: boolean) =>
    setLotes((atuais) => atuais.map((l) => ({ ...l, itens: l.itens.map((i) => ({ ...i, incluir })) })))

  const escolhidos = lotes.flatMap((l) => l.itens).filter((i) => i.incluir)
  const resumo = resumir(escolhidos.map((i) => i.campos))
  const faturasPagas = escolhidos.reduce((soma, i) => (i.campos.tipo === 'fatura' ? soma + i.campos.valor : soma), 0)
  const totalEncontrado = lotes.reduce((soma, l) => soma + l.itens.length, 0)

  // Com vários extratos, vale o saldo mais recente.
  const saldo = lotes
    .flatMap((l) => l.saldo ?? [])
    .reduce<SaldoDoBanco | null>((ultimo, s) => (ultimo && ultimo.data > s.data ? ultimo : s), null)
  const diferenca = saldo ? diferencaDoBanco(comImportados(livro, escolhidos), saldo) : 0
  const ajuste = ajustar ? diferenca : 0
  const nadaAFazer = escolhidos.length === 0 && ajuste === 0

  function importar() {
    if (nadaAFazer || !importarItens(escolhidos, ajuste)) return
    const maisRecente = escolhidos.reduce((m, i) => (i.campos.data > m ? i.campos.data : m), '')
    aoImportar(maisRecente.slice(0, 7))
    aoFechar()
  }

  const revisando = etapa.tipo === 'revisar'

  function abrirComSenha() {
    if (etapa.tipo === 'senha' && senha) void processar([etapa.arquivo, ...etapa.fila], lotes, falhas, senha)
  }

  const avisoDeFalhas = falhas.length > 0 && (
    <Alert severity="warning">
      {falhas.length === 1 ? 'Um arquivo não foi lido:' : `${falhas.length} arquivos não foram lidos:`}
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {falhas.map((falha) => (
          <li key={falha}>{falha}</li>
        ))}
      </Box>
    </Alert>
  )

  return (
    <Janela
      titulo="Importar do banco"
      largura={revisando ? 'md' : 'xs'}
      acao={revisando ? (escolhidos.length || !ajuste ? `Importar ${escolhidos.length}` : 'Ajustar caixa') : etapa.tipo === 'senha' ? 'Abrir' : undefined}
      acaoDesabilitada={revisando ? nadaAFazer : !senha}
      extras={
        revisando ? (
          <Button onClick={() => entrada.current?.click()}>Adicionar arquivos</Button>
        ) : (
          etapa.tipo === 'senha' && (
            <Button
              onClick={() =>
                void processar(etapa.fila, lotes, [...falhas, `${etapa.arquivo.name}: ignorado (protegido por senha).`])
              }
            >
              Pular arquivo
            </Button>
          )
        )
      }
      aoFechar={aoFechar}
      aoEnviar={() => {
        if (revisando) importar()
        else abrirComSenha()
      }}
    >
      <input
        ref={entrada}
        hidden
        multiple
        type="file"
        accept={formatosDoSeletor(FORMATOS_ACEITOS)}
        onChange={(e) => {
          const arquivos = e.target.files
          adicionar(arquivos)
          e.target.value = ''
        }}
      />

      {etapa.tipo === 'escolher' && (
        <>
          <Typography color="textSecondary">
            Envie faturas do cartão e extratos da conta do Nubank, um ou vários de uma vez. Você
            revisa tudo antes de importar. Os arquivos são lidos neste aparelho e não são
            enviados para lugar nenhum. Compras da fatura ficam no cartão e só saem do caixa
            quando o extrato trouxer o pagamento, então importe os dois.
          </Typography>
          {avisoDeFalhas}
          <Box
            onDragOver={(e) => {
              e.preventDefault()
              setArrastando(true)
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={soltar}
            sx={{
              display: 'grid',
              justifyItems: 'center',
              gap: 1.5,
              py: 4,
              px: 2,
              border: 2,
              borderStyle: 'dashed',
              borderRadius: 2,
              borderColor: arrastando ? 'primary.main' : 'divider',
              bgcolor: arrastando ? 'action.hover' : 'transparent',
              textAlign: 'center',
            }}
          >
            <Button variant="contained" onClick={() => entrada.current?.click()}>
              Escolher arquivos
            </Button>
            <Typography variant="body2" color="textSecondary">
              ou arraste para cá: PDF, CSV ou OFX
            </Typography>
          </Box>
          <Typography variant="body2" color="textSecondary">
            Se o banco oferecer CSV ou OFX, prefira: a leitura é mais precisa que a do PDF e
            importar o mesmo período de novo não duplica nada.
          </Typography>
        </>
      )}

      {etapa.tipo === 'lendo' && (
        <Box sx={{ display: 'grid', justifyItems: 'center', gap: 2, py: 5, textAlign: 'center' }}>
          <CircularProgress />
          <Typography color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
            {etapa.total > 1 ? `Lendo ${etapa.atual} de ${etapa.total}: ` : 'Lendo '}
            {etapa.nomeArquivo}…
          </Typography>
        </Box>
      )}

      {etapa.tipo === 'senha' && (
        <>
          <Alert severity="info">
            <strong style={{ overflowWrap: 'anywhere' }}>{etapa.arquivo.name}</strong>: {etapa.erro}
          </Alert>
          <TextField
            autoFocus
            type="password"
            label="Senha do PDF"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </>
      )}

      {etapa.tipo === 'revisar' && (
        <>
          <Typography color="textSecondary">
            {lotes.length === 1 ? '1 arquivo' : `${lotes.length} arquivos`} · {totalEncontrado}{' '}
            encontrados. Confira o tipo e a categoria sugeridos. Itens desmarcados não são importados.
          </Typography>
          {avisoDeFalhas}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size="small" onClick={() => marcarTodos(true)}>
              Marcar todos
            </Button>
            <Button size="small" onClick={() => marcarTodos(false)}>
              Desmarcar todos
            </Button>
          </Box>
          <Box
            component="ul"
            sx={{ listStyle: 'none', m: 0, p: 0, pr: 0.5, maxHeight: '50vh', overflowY: 'auto' }}
          >
            {lotes.map((lote, l) => (
              <Fragment key={`${l}-${lote.nomeArquivo}`}>
                <Box
                  component="li"
                  sx={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 1,
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 1,
                    alignItems: 'baseline',
                    py: 1,
                    bgcolor: 'var(--janela)',
                    borderBottom: 1,
                    borderColor: 'divider',
                  }}
                >
                  <Typography sx={{ fontWeight: 600 }}>{NOMES_ORIGEM[lote.origem]}</Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
                    {lote.nomeArquivo} · {lote.itens.filter((i) => i.incluir).length} de{' '}
                    {lote.itens.length} marcados
                  </Typography>
                </Box>
                {lote.itens.map((item, j) => (
                  <LinhaItem
                    key={`${item.id}-${j}`}
                    item={item}
                    categorias={categorias[item.campos.tipo]}
                    aoMarcar={(incluir) => mudarItem(l, j, (i) => ({ ...i, incluir }))}
                    aoMudarTipo={(tipo) =>
                      mudarItem(l, j, (i) => ({
                        ...i,
                        campos: {
                          ...i.campos,
                          tipo,
                          pagamento: pagamentoValido(tipo, lote.origem),
                          categoria: categorias[tipo].includes(i.campos.categoria) ? i.campos.categoria : 'Outros',
                        },
                      }))
                    }
                    aoMudarCategoria={(categoria) =>
                      mudarItem(l, j, (i) => ({ ...i, campos: { ...i.campos, categoria } }))
                    }
                  />
                ))}
              </Fragment>
            ))}
          </Box>
          {saldo && (
            <Alert severity={diferenca === 0 ? 'success' : 'warning'}>
              O banco informa {formatarReais(saldo.valor)} em {dataDaChave(saldo.data).toLocaleDateString('pt-BR')}
              {diferenca === 0
                ? ', e o caixa vai bater.'
                : `. Com os itens marcados, o caixa desse dia fica em ${formatarReais(saldo.valor - diferenca)}.`}
              {diferenca !== 0 && (
                <FormControlLabel
                  sx={{ display: 'flex' }}
                  control={<Checkbox size="small" checked={ajustar} onChange={(_, marcado) => setAjustar(marcado)} />}
                  label={`Ajustar o caixa em ${formatarReais(diferenca)} para bater, sem contar como ganho nem gasto`}
                />
              )}
            </Alert>
          )}
          <Typography color="textSecondary">
            {escolhidos.length} selecionados · Ganhos {formatarReais(resumo.ganhos)} · Gastos{' '}
            {formatarReais(resumo.gastos)}
            {resumo.investido !== 0 && ` · Investido ${formatarReais(resumo.investido)}`}
            {faturasPagas > 0 && ` · Faturas pagas ${formatarReais(faturasPagas)}`}
          </Typography>
        </>
      )}
    </Janela>
  )
}

interface PropsLinha {
  item: ItemImportacao
  categorias: string[]
  aoMarcar: (incluir: boolean) => void
  aoMudarTipo: (tipo: TipoLancamento) => void
  aoMudarCategoria: (categoria: string) => void
}

function LinhaItem({ item, categorias, aoMarcar, aoMudarTipo, aoMudarCategoria }: PropsLinha) {
  const { campos, incluir, aviso } = item
  const efeito = valorComSinal(campos)
  const seletor = (nome: string) => ({
    select: true,
    size: 'small' as const,
    slotProps: { select: { native: true }, htmlInput: { 'aria-label': nome } },
  })

  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        alignItems: 'center',
        gap: 1,
        py: 1,
        borderBottom: 1,
        borderColor: 'divider',
        gridTemplateColumns: { xs: 'auto minmax(0, 1fr) auto', sm: 'auto minmax(0, 1fr) auto 130px 140px' },
        opacity: incluir ? 1 : 0.6,
      }}
    >
      <Checkbox
        checked={incluir}
        onChange={(_, marcado) => aoMarcar(marcado)}
        slotProps={{ input: { 'aria-label': `Importar ${campos.nome}` } }}
      />
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ overflowWrap: 'anywhere' }}>{campos.nome}</Typography>
        <Typography variant="body2" color="textSecondary">
          {dataDaChave(campos.data).toLocaleDateString('pt-BR')}
        </Typography>
        {aviso && (
          <Typography variant="body2" color="warning.main">
            {aviso}
          </Typography>
        )}
      </Box>
      <Typography sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>
        {efeito > 0 ? '+' : '−'} {formatarReais(campos.valor)}
      </Typography>
      <Box
        sx={{
          gridColumn: { xs: '2 / -1', sm: 'auto' },
          display: { xs: 'grid', sm: 'contents' },
          gridTemplateColumns: '1fr 1fr',
          gap: 1,
        }}
      >
        <TextField
          {...seletor('Tipo')}
          value={campos.tipo}
          onChange={(e) => aoMudarTipo(e.target.value as TipoLancamento)}
        >
          {TIPOS.map((tipo) => (
            <option key={tipo} value={tipo}>
              {NOMES_TIPO[tipo]}
            </option>
          ))}
        </TextField>
        <TextField
          {...seletor('Categoria')}
          value={campos.categoria}
          onChange={(e) => aoMudarCategoria(e.target.value)}
        >
          {categorias.map((categoria) => (
            <option key={categoria} value={categoria}>
              {categoria}
            </option>
          ))}
        </TextField>
      </Box>
    </Box>
  )
}
