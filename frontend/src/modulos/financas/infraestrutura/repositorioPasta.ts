import { criarRepositorioPasta } from '../../../compartilhado/infraestrutura/criarRepositorioPasta'
import { DADOS_INICIAIS } from '../dominio/tipos'
import { validarDados } from '../validacao/validarDados'

export const repositorioPasta = criarRepositorioPasta('financas', DADOS_INICIAIS, validarDados)
