import type { DadosDoModulo } from '../../../compartilhado/funcionalidades/dadosDoModulo'

export interface ModuloParaApagar {
  dados: DadosDoModulo
  /** Dados sem nenhum registro. */
  vazio: object
}

/**
 * Troca os dados de todos os módulos pelos dados vazios. Se uma gravação falhar, volta tudo
 * ao que era. Devolve a função que desfaz.
 */
export function apagarTudo(modulos: readonly ModuloParaApagar[]): () => void {
  const voltar = modulos.map(({ dados }) => dados.preparar(dados.obter()))
  const limpar = modulos.map(({ dados, vazio }) => dados.preparar(vazio))
  if (limpar.some((aplicar) => !aplicar)) throw new Error('Dados vazios inválidos.')

  const desfazer = () => voltar.forEach((aplicar) => aplicar?.())
  try {
    limpar.forEach((aplicar) => aplicar!())
  } catch (erro) {
    desfazer()
    throw erro
  }
  return desfazer
}
