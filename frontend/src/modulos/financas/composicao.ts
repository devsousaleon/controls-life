import { criarDadosDoModulo } from '../../compartilhado/funcionalidades/dadosDoModulo'
import { criarFinancasStore } from './funcionalidades/criarFinancasStore'
import { lerLinhasPdf, lerTexto } from './infraestrutura/lerArquivo'
import { repositorioLocal } from './infraestrutura/repositorioLocal'
import { validarDados } from './validacao/validarDados'

/** Único lugar que escolhe o armazenamento. Para usar uma API, troque o repositório aqui. */
export const financasStore = criarFinancasStore(repositorioLocal)

/** Leitura dos arquivos do banco para importação, feita no navegador. */
export const leitorDeArquivos = { lerLinhasPdf, lerTexto }

/** Acesso do backup aos dados do módulo. */
export const financasDados = criarDadosDoModulo({
  obter: financasStore.obter,
  substituir: financasStore.restaurar,
  validar: validarDados,
  contar: ({ lancamentos }) => lancamentos.length,
  unidade: ['lançamento', 'lançamentos'],
})
