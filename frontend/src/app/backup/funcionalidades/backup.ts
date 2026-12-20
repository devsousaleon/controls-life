import { APP, VERSAO, type BackupLido, type ModuloComDados } from '../validacao/validarBackup'

/** Reúne os dados de todos os módulos em um JSON compacto. */
export const gerarBackup = (modulos: readonly ModuloComDados[], agora: Date): string =>
  JSON.stringify({
    app: APP,
    versao: VERSAO,
    criadoEm: agora.toISOString(),
    modulos: Object.fromEntries(modulos.map(({ id, dados }) => [id, dados.obter()])),
  })

/**
 * Troca os dados atuais pelos do backup. Se uma gravação falhar, volta tudo ao que era.
 * Devolve a função que desfaz a restauração.
 */
export function aplicarBackup(
  { itens }: BackupLido,
  modulos: readonly ModuloComDados[],
): () => void {
  const voltar = modulos
    .filter(({ id }) => itens.some((item) => item.id === id))
    .map(({ dados }) => dados.preparar(dados.obter()))
  const desfazer = () => voltar.forEach((aplicar) => aplicar?.())

  try {
    itens.forEach(({ aplicar }) => aplicar())
  } catch (erro) {
    desfazer()
    throw erro
  }
  return desfazer
}
