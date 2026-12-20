import { criarDadosDoModulo } from '../../compartilhado/funcionalidades/dadosDoModulo'
import { criarRotinaStore } from './funcionalidades/criarRotinaStore'
import { repositorioLocal } from './infraestrutura/repositorioLocal'
import { validarDados } from './validacao/validarDados'

/** Único lugar que escolhe o armazenamento. Para usar uma API, troque o repositório aqui. */
export const rotinaStore = criarRotinaStore(repositorioLocal)

/** Acesso do backup aos dados do módulo. */
export const rotinaDados = criarDadosDoModulo({
  obter: rotinaStore.obter,
  substituir: rotinaStore.substituir,
  validar: validarDados,
  contar: ({ tarefas }) => tarefas.length,
  unidade: ['tarefa', 'tarefas'],
})
