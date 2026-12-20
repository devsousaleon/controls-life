import { Fragment, useRef, useState, type DragEvent, type FormEvent } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import { dataDaChave } from '../../../../compartilhado/funcionalidades/tempo'
import { formatarReais } from '../../dominio/dinheiro'
import { efeitoNoCaixa, resumir } from '../../dominio/resumo'
import type { ItemImportacao, Origem } from '../../dominio/importacao/tipos'
import { categoriasDoTipo } from '../../dominio/organizacao'
import { OUTROS, TIPOS, type Categorias, type TipoLancamento } from '../../dominio/tipos'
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
  const { categorias } = useFinancas()
  const entrada = useRef<HTMLInputElement>(null)
  const [etapa, setEtapa] = useState<Etapa>({ tipo: 'escolher' })
  const [lotes, setLotes] = useState<Lote[]>([])
  /** Arquivos que não puderam ser lidos, com o motivo. */
  const [falhas, setFalhas] = useState<string[]>([])
  const [senha, setSenha] = useState('')
  const [arrastando, setArrastando] = useState(false)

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
        novosLotes.push({ nomeArquivo: arquivo.name, origem: resultado.origem, itens: resultado.itens })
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
  const totalEncontrado = lotes.reduce((soma, l) => soma + l.itens.length, 0)

  function importar(evento: FormEvent) {
    evento.preventDefault()
    if (!escolhidos.length) return
    importarItens(escolhidos)
    const maisRecente = escolhidos.reduce((m, i) => (i.campos.data > m ? i.campos.data : m), '')
    aoImportar(maisRecente.slice(0, 7))
    aoFechar()
  }

  const revisando = etapa.tipo === 'revisar'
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
    <Dialog
      open
      onClose={aoFechar}
      fullWidth
      maxWidth={revisando ? 'md' : 'xs'}
      slotProps={{ paper: { sx: { mx: { xs: 1, sm: 4 }, width: { xs: 'calc(100% - 16px)', sm: undefined } } } }}
    >
      <form onSubmit={importar} noValidate>
        <DialogTitle>Importar do banco</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, px: { xs: 2, sm: 3 } }}>
          <input
            ref={entrada}
            hidden
            multiple
            type="file"
            accept={FORMATOS_ACEITOS}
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
                revisa tudo antes de importar. Os arquivos são lidos aqui no navegador e não são
                enviados para lugar nenhum.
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
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && senha) {
                    e.preventDefault()
                    void processar([etapa.arquivo, ...etapa.fila], lotes, falhas, senha)
                  }
                }}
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
                        bgcolor: 'background.paper',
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
                        categorias={categorias}
                        aoMarcar={(incluir) => mudarItem(l, j, (i) => ({ ...i, incluir }))}
                        aoMudarTipo={(tipo) =>
                          mudarItem(l, j, (i) => ({
                            ...i,
                            campos: {
                              ...i.campos,
                              tipo,
                              categoria: categoriasDoTipo({ categorias }, tipo).some((c) => c.nome === i.campos.categoria)
                                ? i.campos.categoria
                                : OUTROS,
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
              <Typography color="textSecondary">
                {escolhidos.length} selecionados · Ganhos {formatarReais(resumo.ganhos)} · Gastos{' '}
                {formatarReais(resumo.gastos)}
                {resumo.investido !== 0 && ` · Investido ${formatarReais(resumo.investido)}`}
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap' }}>
          {revisando && (
            <Button sx={{ mr: 'auto' }} onClick={() => entrada.current?.click()}>
              Adicionar arquivos
            </Button>
          )}
          {etapa.tipo === 'senha' && (
            <Button sx={{ mr: 'auto' }} onClick={() => void processar(etapa.fila, lotes, [...falhas, `${etapa.arquivo.name}: ignorado (protegido por senha).`])}>
              Pular arquivo
            </Button>
          )}
          <Button onClick={aoFechar}>Cancelar</Button>
          {etapa.tipo === 'senha' && (
            <Button
              variant="contained"
              disabled={!senha}
              onClick={() => void processar([etapa.arquivo, ...etapa.fila], lotes, falhas, senha)}
            >
              Abrir
            </Button>
          )}
          {revisando && (
            <Button type="submit" variant="contained" disabled={!escolhidos.length}>
              Importar {escolhidos.length}
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  )
}

interface PropsLinha {
  item: ItemImportacao
  categorias: Categorias
  aoMarcar: (incluir: boolean) => void
  aoMudarTipo: (tipo: TipoLancamento) => void
  aoMudarCategoria: (categoria: string) => void
}

function LinhaItem({ item, categorias, aoMarcar, aoMudarTipo, aoMudarCategoria }: PropsLinha) {
  const { campos, incluir, aviso } = item
  const efeito = efeitoNoCaixa(campos)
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
          {incluir && (campos.tipo !== item.sugerido.tipo || campos.categoria !== item.sugerido.categoria) &&
            ' · O app vai lembrar desta correção'}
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
          {categoriasDoTipo({ categorias }, campos.tipo).map(({ nome }) => (
            <option key={nome} value={nome}>
              {nome}
            </option>
          ))}
        </TextField>
      </Box>
    </Box>
  )
}
