import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { financasStore, leitorDeArquivos } from '../composicao'
import { montarItens, regrasCorrigidas } from '../dominio/importacao/classificar'
import { lerCsv } from '../dominio/importacao/csv'
import { lerOfx } from '../dominio/importacao/ofx'
import { lerPdfNubank } from '../dominio/importacao/pdfNubank'
import type { ItemImportacao, Leitura, Origem } from '../dominio/importacao/tipos'

export const FORMATOS_ACEITOS = '.pdf,.csv,.ofx,application/pdf,text/csv,application/x-ofx'

export type ResultadoImportacao =
  | { ok: true; origem: Origem; itens: ItemImportacao[] }
  | { ok: false; erro: string; pedirSenha?: boolean }

const NADA_ENCONTRADO =
  'Não encontramos lançamentos neste arquivo. Envie a fatura do cartão ou o extrato da conta do Nubank.'

async function ler(arquivo: File, hoje: string, senha?: string): Promise<Leitura | ResultadoImportacao | null> {
  const extensao = arquivo.name.toLowerCase().split('.').pop()
  if (extensao === 'pdf' || arquivo.type === 'application/pdf') {
    const pdf = await leitorDeArquivos.lerLinhasPdf(arquivo, senha)
    if (pdf.ok) return lerPdfNubank(pdf.linhas, hoje)
    if (pdf.motivo === 'invalido') return { ok: false, erro: 'Não foi possível abrir este PDF.' }
    return {
      ok: false,
      pedirSenha: true,
      erro: pdf.motivo === 'senha' ? 'Este PDF é protegido por senha.' : 'Senha incorreta. Tente de novo.',
    }
  }
  const texto = await leitorDeArquivos.lerTexto(arquivo)
  if (extensao === 'ofx' || /<OFX>/i.test(texto)) return lerOfx(texto)
  if (extensao === 'csv') return lerCsv(texto)
  return { ok: false, erro: 'Use um arquivo PDF, CSV ou OFX.' }
}

/**
 * Lê um arquivo do banco e devolve os lançamentos sugeridos para a pessoa revisar.
 * `doLote` são os itens dos arquivos lidos antes na mesma importação, para não duplicar entre eles.
 */
export async function lerArquivoDoBanco(
  arquivo: File,
  hoje: string,
  opcoes: { senha?: string; doLote?: ItemImportacao[] } = {},
): Promise<ResultadoImportacao> {
  const { senha, doLote = [] } = opcoes
  const leitura = await ler(arquivo, hoje, senha)
  if (!leitura) return { ok: false, erro: NADA_ENCONTRADO }
  if ('ok' in leitura) return leitura
  if (!leitura.movimentos.length) return { ok: false, erro: NADA_ENCONTRADO }
  const { lancamentos, regras } = financasStore.obter()
  const itens = montarItens(leitura.movimentos, lancamentos, hoje, doLote, regras)
  return { ok: true, origem: leitura.origem, itens }
}

/**
 * Grava os itens escolhidos e oferece desfazer. As categorias que a pessoa corrigiu viram regras,
 * usadas nas próximas importações.
 */
export function importarItens(itens: ItemImportacao[]) {
  const anterior = financasStore.obter()
  const regras = regrasCorrigidas(itens)
  financasStore.importar(itens, regras)
  const criados = financasStore.obter().lancamentos.length - anterior.lancamentos.length
  const aprendidas = new Set(regras.map((r) => r.chave)).size
  const texto = criados === 1 ? '1 lançamento importado.' : `${criados} lançamentos importados.`
  mostrarRetorno(
    aprendidas > 0
      ? `${texto} ${aprendidas === 1 ? '1 categoria corrigida foi lembrada' : `${aprendidas} categorias corrigidas foram lembradas`} para as próximas vezes.`
      : texto,
    () => financasStore.restaurar(anterior),
  )
}
