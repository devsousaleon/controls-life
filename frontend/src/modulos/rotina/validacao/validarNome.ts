/** Confere o nome de uma rotina ou categoria. Devolve o problema, ou null. */
export function validarNome(
  nome: string,
  existentes: { id: string; nome: string }[],
  proprioId?: string,
): string | null {
  const limpo = nome.trim()
  if (!limpo) return 'Informe um nome.'
  if (limpo.length > 40) return 'Use até 40 caracteres.'
  const igual = (outro: string) => outro.localeCompare(limpo, 'pt-BR', { sensitivity: 'base' }) === 0
  return existentes.some((e) => e.id !== proprioId && igual(e.nome)) ? 'Já existe um item com esse nome.' : null
}
