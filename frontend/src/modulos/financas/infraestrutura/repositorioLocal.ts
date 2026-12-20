import { criarRepositorioLocal } from '../../../compartilhado/infraestrutura/criarRepositorioLocal'
import { DADOS_INICIAIS } from '../dominio/tipos'
import { validarDados } from '../validacao/validarDados'

export const repositorioLocal = criarRepositorioLocal(
  'controls-life:financas',
  DADOS_INICIAIS,
  validarDados,
)
