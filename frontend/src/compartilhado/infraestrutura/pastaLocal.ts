import { useSyncExternalStore } from 'react'
import { mostrarRetorno } from '../funcionalidades/retorno'
import { ehObjeto } from '../funcionalidades/tipos'
import { gravarConfiguracao, lerConfiguracao } from './configuracao'
import { desktop, type PastaDesktop } from './desktop'
import { APP, ARQUIVO, VERSAO } from './formatoArquivo'

const CHAVE_PASTA = 'pasta'
const LEITURA_E_ESCRITA = { mode: 'readwrite' } as const

export type EstadoPasta =
  | { tipo: 'carregando' }
  | { tipo: 'sem-suporte' }
  | { tipo: 'sem-pasta' }
  /**
   * No navegador: a permissão foi esquecida e precisa de um clique para pedir de novo.
   * No aplicativo: a pasta salva não abriu (foi movida, apagada ou está sem acesso).
   */
  | { tipo: 'sem-permissao'; nome: string }
  | {
      tipo: 'pronta'
      nome: string
      /** Caminho completo, só no aplicativo para Windows. */
      caminho?: string
      salvando: boolean
      erro: boolean
      salvoEm: Date | null
    }

/** Onde os dados ficam: uma pasta do navegador ou uma pasta aberta pelo aplicativo. */
interface Alvo {
  nome: string
  caminho?: string
  ler(arquivo: string): Promise<{ texto: string; versao: number } | null>
  escrever(arquivo: string, texto: string): Promise<number>
  /** Pede o acesso de novo. Devolve false se a pessoa negou. */
  permitir(): Promise<boolean>
}

let estado: EstadoPasta = { tipo: 'carregando' }
let pasta: Alvo | null = null
/** Dados de cada módulo, como estão no arquivo. */
let conteudo: Record<string, unknown> = {}
/** Texto lido do arquivo, para guardar uma cópia se algum módulo estiver danificado. */
let textoLido: string | null = null
let copiaGuardada = false
/** Data do arquivo que conhecemos, para notar mudanças feitas fora desta aba. */
let versaoConhecida = 0
let gravando = false
let pendente = false

const ouvintesEstado = new Set<() => void>()
const ouvintesDados = new Set<() => void>()

function definirEstado(novo: EstadoPasta) {
  estado = novo
  ouvintesEstado.forEach((avisar) => avisar())
}

function atualizarPronta(mudanca: Partial<Extract<EstadoPasta, { tipo: 'pronta' }>>) {
  if (estado.tipo === 'pronta') definirEstado({ ...estado, ...mudanca })
}

// ---------- Leitura ----------

type Leitura = { tipo: 'vazia' } | { tipo: 'ok'; modulos: Record<string, unknown> } | { tipo: 'invalida' }

function interpretar(texto: string): Leitura {
  try {
    const valor: unknown = JSON.parse(texto)
    if (ehObjeto(valor) && valor.app === APP && ehObjeto(valor.modulos)) {
      return { tipo: 'ok', modulos: valor.modulos }
    }
  } catch {
    // Cai no inválido abaixo.
  }
  return { tipo: 'invalida' }
}

async function lerArquivo(alvo: FileSystemDirectoryHandle, nome: string) {
  try {
    const arquivo = await (await alvo.getFileHandle(nome)).getFile()
    return { texto: await arquivo.text(), versao: arquivo.lastModified }
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === 'NotFoundError') return null
    throw erro
  }
}

async function escreverArquivo(alvo: FileSystemDirectoryHandle, nome: string, texto: string) {
  const arquivo = await alvo.getFileHandle(nome, { create: true })
  // Grava num arquivo temporário e troca no fim: uma falha no meio não estraga o original.
  const escrita = await arquivo.createWritable()
  await escrita.write(texto)
  await escrita.close()
  return (await arquivo.getFile()).lastModified
}

const alvoNavegador = (alvo: FileSystemDirectoryHandle): Alvo => ({
  nome: alvo.name,
  ler: (nome) => lerArquivo(alvo, nome),
  escrever: (nome, texto) => escreverArquivo(alvo, nome, texto),
  permitir: async () => (await alvo.requestPermission(LEITURA_E_ESCRITA)) === 'granted',
})

/** No aplicativo, quem lê e grava é o processo principal: sem pedir permissão a cada abertura. */
const alvoDesktop = ({ nome, caminho }: PastaDesktop): Alvo => ({
  nome,
  caminho,
  ler: (arquivo) => desktop!.pasta.ler(caminho, arquivo),
  escrever: (arquivo, texto) => desktop!.pasta.escrever(caminho, arquivo, texto),
  permitir: async () => true,
})

/** Guarda o arquivo como estava, uma vez por leitura, antes de seguir com dados vazios. */
async function guardarCopia(texto: string) {
  if (!pasta || copiaGuardada) return
  copiaGuardada = true
  const carimbo = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-')
  const nome = `controls-life.danificado-${carimbo}.json`
  try {
    await pasta.escrever(nome, texto)
    mostrarRetorno(`Parte dos dados da pasta estava danificada. Uma cópia foi salva em ${nome}.`)
  } catch {
    mostrarRetorno('Parte dos dados da pasta estava danificada e não foi possível guardar uma cópia.')
  }
}

// ---------- Gravação ----------

const gerarTexto = () =>
  JSON.stringify(
    { app: APP, versao: VERSAO, criadoEm: new Date().toISOString(), modulos: conteudo },
    null,
    2,
  )

/** Grava uma vez por vez; mudanças feitas durante uma gravação saem na seguinte. */
async function gravar() {
  if (gravando) return
  gravando = true
  atualizarPronta({ salvando: true })
  let erro = false
  while (pendente && pasta) {
    pendente = false
    try {
      versaoConhecida = await pasta.escrever(ARQUIVO, gerarTexto())
    } catch {
      // Fica pendente: sai na próxima mudança ou em "Tentar de novo".
      pendente = true
      erro = true
      break
    }
  }
  gravando = false
  atualizarPronta(erro ? { salvando: false, erro } : { salvando: false, erro, salvoEm: new Date() })
}

function agendarGravacao() {
  pendente = true
  void gravar()
}

/** Termina as gravações em andamento. O aplicativo chama antes de fechar a janela. */
async function aguardarGravacoes() {
  if (pendente && !gravando) await gravar()
  while (gravando) await new Promise((resolver) => setTimeout(resolver, 50))
}

// ---------- Conexão ----------

/**
 * Passa a usar a pasta. Se ela já tem um arquivo do Controls Life, os dados vêm dele;
 * se não, o arquivo é criado com os dados atuais (vazios na primeira vez).
 */
export const abrirPasta = (alvo: FileSystemDirectoryHandle) => abrirAlvo(alvoNavegador(alvo))

async function abrirAlvo(alvo: Alvo) {
  const lido = await alvo.ler(ARQUIVO)
  const leitura: Leitura = lido ? interpretar(lido.texto) : { tipo: 'vazia' }

  pasta = alvo
  textoLido = lido?.texto ?? null
  copiaGuardada = false
  pendente = false
  if (leitura.tipo === 'ok') conteudo = leitura.modulos
  if (leitura.tipo === 'invalida') conteudo = {}
  versaoConhecida = lido?.versao ?? 0

  // Os módulos recebem os dados antes de aparecerem na tela.
  ouvintesDados.forEach((avisar) => avisar())
  definirEstado({
    tipo: 'pronta',
    nome: alvo.nome,
    caminho: alvo.caminho,
    salvando: false,
    erro: false,
    salvoEm: leitura.tipo === 'ok' ? new Date(lido!.versao) : null,
  })

  if (leitura.tipo === 'invalida') await guardarCopia(lido!.texto)
  if (leitura.tipo !== 'ok') agendarGravacao()
}

/** Confere a pasta guardada na última visita. Chamada uma vez, ao abrir o sistema. */
export async function iniciarPasta() {
  if (desktop) return iniciarPastaDesktop()
  if (!window.showDirectoryPicker) return definirEstado({ tipo: 'sem-suporte' })

  window.addEventListener('focus', recarregarSeMudou)
  document.addEventListener('visibilitychange', recarregarSeMudou)
  window.addEventListener('beforeunload', (evento) => {
    if (gravando || pendente) evento.preventDefault()
  })

  try {
    const guardada = await lerConfiguracao<FileSystemDirectoryHandle>(CHAVE_PASTA)
    if (!guardada) return definirEstado({ tipo: 'sem-pasta' })
    if ((await guardada.queryPermission(LEITURA_E_ESCRITA)) === 'granted') {
      await abrirPasta(guardada)
    } else {
      pasta = alvoNavegador(guardada)
      definirEstado({ tipo: 'sem-permissao', nome: guardada.name })
    }
  } catch {
    definirEstado({ tipo: 'sem-pasta' })
  }
}

async function iniciarPastaDesktop() {
  // No Electron, cancelar o beforeunload trava o fechamento; o aplicativo chama esta função antes.
  window.controlsLifeAntesDeFechar = aguardarGravacoes
  window.addEventListener('focus', recarregarSeMudou)
  document.addEventListener('visibilitychange', recarregarSeMudou)

  const salva = await desktop!.pasta.salva().catch(() => null)
  if (!salva) return definirEstado({ tipo: 'sem-pasta' })
  pasta = alvoDesktop(salva)
  try {
    await abrirAlvo(pasta)
  } catch {
    definirEstado({ tipo: 'sem-permissao', nome: salva.nome })
  }
}

/** Abre o seletor de pastas. Devolve uma mensagem de erro, ou null. */
export async function escolherPasta(): Promise<string | null> {
  if (desktop) {
    let escolhida: PastaDesktop | null
    try {
      escolhida = await desktop.pasta.escolher()
    } catch {
      return 'Não foi possível abrir o seletor de pastas.'
    }
    if (!escolhida) return null // Cancelado.
    try {
      await abrirAlvo(alvoDesktop(escolhida))
      await desktop.pasta.usar(escolhida.caminho)
      return null
    } catch {
      return 'Não foi possível usar esta pasta. Escolha outra.'
    }
  }

  let escolhida: FileSystemDirectoryHandle
  try {
    escolhida = await window.showDirectoryPicker!({ id: APP, mode: 'readwrite', startIn: 'documents' })
  } catch {
    return null // Cancelado.
  }
  try {
    await abrirPasta(escolhida)
    await gravarConfiguracao(CHAVE_PASTA, escolhida)
    return null
  } catch {
    return 'Não foi possível usar esta pasta. Escolha outra.'
  }
}

/** Pede de novo a permissão da pasta já escolhida. Precisa vir de um clique. */
export async function permitirPasta(): Promise<string | null> {
  if (!pasta) return escolherPasta()
  try {
    if (!(await pasta.permitir())) {
      return 'Sem permissão, o sistema não consegue ler nem salvar os dados.'
    }
    if (estado.tipo === 'pronta') {
      pendente = true
      await gravar()
    } else {
      await abrirAlvo(pasta)
    }
    return null
  } catch {
    return 'Não foi possível abrir a pasta. Ela pode ter sido movida ou apagada. Escolha de novo.'
  }
}

/** Abre a pasta de dados no Explorador de Arquivos. Só no aplicativo. */
export async function mostrarPasta(): Promise<string | null> {
  if (!desktop || !pasta?.caminho) return null
  try {
    await desktop.pasta.mostrar(pasta.caminho)
    return null
  } catch {
    return 'Não foi possível abrir a pasta no Explorador de Arquivos.'
  }
}

/** Traz mudanças feitas no arquivo por outra aba ou programa, ao voltar para esta aba. */
async function recarregarSeMudou() {
  if (document.hidden || !pasta || estado.tipo !== 'pronta' || gravando || pendente) return
  try {
    const lido = await pasta.ler(ARQUIVO)
    if (!lido || lido.versao === versaoConhecida || gravando || pendente) return
    const leitura = interpretar(lido.texto)
    if (leitura.tipo !== 'ok') return
    conteudo = leitura.modulos
    textoLido = lido.texto
    copiaGuardada = false
    versaoConhecida = lido.versao
    ouvintesDados.forEach((avisar) => avisar())
  } catch {
    // Sem acesso agora; a próxima gravação mostra o erro.
  }
}

// ---------- Acesso dos repositórios ----------

export const lerModulo = (id: string): unknown => conteudo[id]

export function gravarModulo(id: string, dados: unknown) {
  conteudo = { ...conteudo, [id]: dados }
  agendarGravacao()
}

/** Chamado quando um módulo não passa na validação. */
export function avisarModuloDanificado() {
  if (textoLido !== null) void guardarCopia(textoLido)
}

export function observarDados(aoMudar: () => void) {
  ouvintesDados.add(aoMudar)
  return () => {
    ouvintesDados.delete(aoMudar)
  }
}

function assinarEstado(aoMudar: () => void) {
  ouvintesEstado.add(aoMudar)
  return () => {
    ouvintesEstado.delete(aoMudar)
  }
}

export const usePasta = () => useSyncExternalStore(assinarEstado, () => estado)

/** Só o tipo do estado: não muda a cada gravação, então não redesenha o sistema todo. */
export const useTipoPasta = () => useSyncExternalStore(assinarEstado, () => estado.tipo)
