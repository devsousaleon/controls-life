import {
  chaveDoDia,
  dataDaChave,
  formatarData,
  formatarDuracao,
  formatarHorario,
  formatarSaldo,
  somarDias,
} from '../../../compartilhado/funcionalidades/tempo'
import { baixarArquivo } from '../../../compartilhado/infraestrutura/baixarArquivo'
import { totalDePausas } from '../dominio/jornada'
import { resumir, type LinhaHistorico } from '../dominio/resumo'
import { ETAPAS } from '../dominio/tipos'
import { NOMES_DOS_TIPOS } from './textos'

/** Folha A4, em pontos. A origem do PDF fica embaixo, à esquerda. */
const LARGURA = 595
const ALTURA = 842
const MARGEM = 40
const LINHA = 19

const COLUNAS = [
  { nome: 'Dia', x: MARGEM },
  { nome: 'Entrada', x: 106 },
  { nome: 'Almoço', x: 156 },
  { nome: 'Volta', x: 206 },
  { nome: 'Saída', x: 256 },
  { nome: 'Pausas', x: 306 },
  { nome: 'Total', x: 354 },
  { nome: 'Saldo', x: 400 },
  { nome: 'Observação', x: 452 },
]
const MAXIMO_DA_OBSERVACAO = 23

/** Tudo vira ASCII: os acentos do Latin-1 vão como código octal, e o resto vira "?". */
function textoPdf(texto: string): string {
  return [...texto.normalize('NFC').replace(/[−–]/g, '-').replaceAll('…', '...')]
    .map((letra) => {
      const codigo = letra.codePointAt(0)!
      if ('()\\'.includes(letra)) return `\\${letra}`
      if (codigo >= 32 && codigo < 127) return letra
      return codigo >= 160 && codigo < 256 ? `\\${codigo.toString(8)}` : '?'
    })
    .join('')
}

const escrever = (x: number, y: number, texto: string, tamanho = 9, negrito = false) =>
  `BT /${negrito ? 'F2' : 'F1'} ${tamanho} Tf ${x} ${y} Td (${textoPdf(texto)}) Tj ET`
const tracar = (y: number) => `0.8 G ${MARGEM} ${y} m ${LARGURA - MARGEM} ${y} l S`

function montarArquivo(conteudo: string): string {
  const fonte = (nome: string) =>
    `<< /Type /Font /Subtype /Type1 /BaseFont /${nome} /Encoding /WinAnsiEncoding >>`
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA} ${ALTURA}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>`,
    `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,
    fonte('Helvetica'),
    fonte('Helvetica-Bold'),
  ]
  let arquivo = '%PDF-1.4\n'
  const posicoes = objetos.map((objeto, i) => {
    const posicao = arquivo.length
    arquivo += `${i + 1} 0 obj\n${objeto}\nendobj\n`
    return posicao
  })
  const inicio = arquivo.length
  const tabela = posicoes.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')
  return `${arquivo}xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${tabela}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicio}\n%%EOF\n`
}

function celulas(data: string, linha?: LinhaHistorico): string[] {
  const nome = `${data.slice(8)} ${formatarData(dataDaChave(data), { weekday: 'short' }).replace('.', '')}`
  if (!linha) return [nome]
  const { dia, total, saldo } = linha
  const horarios = ETAPAS.map((e) =>
    dia[e] === undefined ? '' : `${formatarHorario(dia[e])}${dia.manuais?.includes(e) ? '*' : ''}`,
  )
  const pausas = totalDePausas(dia)
  const nota = [dia.tipo && NOMES_DOS_TIPOS[dia.tipo], dia.observacao].filter(Boolean).join(': ')
  return [
    nome,
    ...horarios,
    pausas ? formatarDuracao(pausas) : '',
    dia.entrada === undefined ? '' : formatarDuracao(total),
    saldo === null ? 'Incompleto' : formatarSaldo(saldo),
    nota.length > MAXIMO_DA_OBSERVACAO ? `${nota.slice(0, MAXIMO_DA_OBSERVACAO - 1)}…` : nota,
  ]
}

/** Folha do mês em uma página, com todos os dias, para conferir ou imprimir. */
export function gerarPdf(linhas: LinhaHistorico[], mes: string, banco: number): string {
  const porDia = new Map(linhas.map((l) => [l.data, l]))
  const resumo = resumir(linhas)
  const titulo = formatarData(dataDaChave(`${mes}-01`), { month: 'long', year: 'numeric' })
  const partes = [
    escrever(MARGEM, ALTURA - 52, 'Folha de ponto', 18, true),
    escrever(MARGEM, ALTURA - 70, titulo, 11),
    escrever(
      MARGEM,
      ALTURA - 92,
      `Trabalhadas: ${formatarDuracao(resumo.total)}    Saldo do mês: ${formatarSaldo(resumo.saldo)}    Banco de horas: ${formatarSaldo(banco)}`,
      10,
      true,
    ),
    ...COLUNAS.map(({ nome, x }) => escrever(x, ALTURA - 118, nome, 9, true)),
    tracar(ALTURA - 124),
  ]
  let y = ALTURA - 124
  for (let data = `${mes}-01`; data.startsWith(mes); data = somarDias(data, 1)) {
    celulas(data, porDia.get(data)).forEach((texto, i) => {
      if (texto) partes.push(escrever(COLUNAS[i]!.x, y - 13, texto))
    })
    y -= LINHA
    partes.push(tracar(y))
  }
  const emissao = dataDaChave(chaveDoDia(new Date())).toLocaleDateString('pt-BR')
  partes.push(escrever(MARGEM, y - 18, `* Horário corrigido à mão. Gerado pelo Controls Life em ${emissao}.`, 8))
  return montarArquivo(partes.join('\n'))
}

export const exportarPdf = (linhas: LinhaHistorico[], mes: string, banco: number) =>
  baixarArquivo(`ponto-${mes}.pdf`, gerarPdf(linhas, mes, banco), 'application/pdf')
