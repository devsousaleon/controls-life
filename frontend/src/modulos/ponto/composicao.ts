import { criarDadosDoModulo } from '../../compartilhado/funcionalidades/dadosDoModulo'
import { criarPontoStore } from './funcionalidades/criarPontoStore'
import { repositorioLocal } from './infraestrutura/repositorioLocal'
import { validarDados } from './validacao/validarDados'

/** Único lugar que escolhe o armazenamento. Para usar uma API, troque o repositório aqui. */
export const pontoStore = criarPontoStore(repositorioLocal)

/** Acesso do backup aos dados do módulo. */
export const pontoDados = criarDadosDoModulo({
  obter: pontoStore.obter,
  substituir: pontoStore.substituir,
  validar: validarDados,
  contar: ({ dias }) => Object.keys(dias).length,
  unidade: ['dia', 'dias'],
})
