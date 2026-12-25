import { categoriaExiste } from '../dominio/categorias'
import type { Livro, TipoLancamento } from '../dominio/tipos'

const TAMANHO_NOME = 30

/** Devolve o problema do nome, ou null. `atual` é a categoria que está sendo renomeada. */
export function validarCategoria(livro: Livro, tipo: TipoLancamento, texto: string, atual?: string): string | null {
  const nome = texto.trim()
  if (!nome) return 'Informe um nome.'
  if (nome.length > TAMANHO_NOME) return `Use até ${TAMANHO_NOME} caracteres.`
  const outras = { ...livro, categorias: { ...livro.categorias, [tipo]: livro.categorias[tipo].filter((c) => c !== atual) } }
  return categoriaExiste(outras, tipo, nome) ? 'Esta categoria já existe.' : null
}
