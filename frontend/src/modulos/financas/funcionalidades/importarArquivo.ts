import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { financasStore, leitorDeArquivos } from '../composicao'
import { montarItens } from '../dominio/importacao/classificar'
import { lerCsv } from '../dominio/importacao/csv'
import { lerOfx } from '../dominio/importacao/ofx'
import { lerPdfNubank } from '../dominio/importacao/pdfNubank'
import type { ItemImportacao, Leitura, Origem, SaldoDoBanco } from '../dominio/importacao/tipos'
import { CATEGORIA_RESERVA } from '../dominio/tipos'

export const FORMATOS_ACEITOS = '.pdf,.csv,.ofx,application/pdf,text/csv,application/x-ofx'

export type ResultadoImportacao =
  | { ok: true; origem: Origem; itens: ItemImportacao[]; saldo?: SaldoDoBanco }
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
  const { lancamentos, categorias } = financasStore.obter()
  const itens = montarItens(leitura.movimentos, lancamentos, hoje, doLote).map((item) =>
    // A categoria sugerida pode ter sido removida ou renomeada pela pessoa.
    categorias[item.campos.tipo].includes(item.campos.categoria)
      ? item
      : { ...item, campos: { ...item.campos, categoria: CATEGORIA_RESERVA } },
  )
  return { ok: true, origem: leitura.origem, itens, saldo: leitura.saldo }
}

/**
 * Grava os itens escolhidos e oferece desfazer. `ajuste` corrige o caixa para bater com o banco.
 * Devolve false se não foi possível salvar.
 */
export function importarItens(itens: ItemImportacao[], ajuste = 0): boolean {
  const anterior = financasStore.obter()
  if (!tentarSalvar(() => financasStore.importar(itens, ajuste))) return false
  const { lancamentos } = financasStore.obter()
  const criados = lancamentos.length - anterior.lancamentos.length
  // Os que já existiam mantêm a posição na lista.
  const mudados = anterior.lancamentos.filter((l, i) => l !== lancamentos[i]).length
  const importados = criados === 1 ? '1 lançamento importado.' : `${criados} lançamentos importados.`
  const noCartao = mudados === 1 ? '1 passou para o cartão.' : `${mudados} passaram para o cartão.`
  mostrarRetorno(
    [
      (criados > 0 || (mudados === 0 && ajuste === 0)) && importados,
      mudados > 0 && noCartao,
      ajuste !== 0 && 'Caixa ajustado pelo banco.',
    ]
     .filter(Boolean).join(' '),
    () => financasStore.restaurar(anterior),
  )
  return true
}
