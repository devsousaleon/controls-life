import { describe, expect, it } from 'vitest'
import { criarDadosDoModulo } from '../../../compartilhado/funcionalidades/dadosDoModulo'
import { DADOS_INICIAIS as FINANCAS_VAZIO } from '../../../modulos/financas/dominio/tipos'
import { validarDados as validarFinancas } from '../../../modulos/financas/validacao/validarDados'
import { DADOS_INICIAIS as PONTO_VAZIO } from '../../../modulos/ponto/dominio/tipos'
import { validarDados as validarPonto } from '../../../modulos/ponto/validacao/validarDados'
import { DADOS_INICIAIS as ROTINA_VAZIO } from '../../../modulos/rotina/dominio/tipos'
import { validarDados as validarRotina } from '../../../modulos/rotina/validacao/validarDados'
import { apagarTudo } from '../funcionalidades/apagarTudo'

const FINANCAS = {
  inicial: { caixa: 100, investido: 200 },
  lancamentos: [
    { id: 'a', tipo: 'gasto', nome: 'Pão', valor: 590, categoria: 'Mercado', data: '2026-12-16', observacao: '', fixoId: null },
  ],
  fixos: [],
}

function modulo<T extends object>(inicial: T, vazio: T, validar: (v: unknown) => T | null, antes = () => {}) {
  let atual = inicial
  const dados = criarDadosDoModulo({
    obter: () => atual,
    substituir(novo: T) {
      antes()
      atual = novo
    },
    validar,
    contar: () => 1,
    unidade: ['registro', 'registros'],
  })
  return { dados, vazio }
}

describe('apagar tudo', () => {
  it('os dados vazios de cada módulo passam na validação', () => {
    expect(validarFinancas(FINANCAS_VAZIO)).toEqual(FINANCAS_VAZIO)
    expect(validarRotina(ROTINA_VAZIO)).toEqual(ROTINA_VAZIO)
    expect(validarPonto(PONTO_VAZIO)).toEqual(PONTO_VAZIO)
  })

  it('apaga todos os módulos e desfaz', () => {
    const modulos = [
      modulo(validarFinancas(FINANCAS)!, FINANCAS_VAZIO, validarFinancas),
      modulo(ROTINA_VAZIO, ROTINA_VAZIO, validarRotina),
    ]
    const desfazer = apagarTudo(modulos)
    expect(modulos[0]!.dados.obter()).toEqual(FINANCAS_VAZIO)
    desfazer()
    expect(modulos[0]!.dados.obter()).toEqual(validarFinancas(FINANCAS))
  })

  it('volta tudo ao que era se uma gravação falhar', () => {
    let falhar = true
    const modulos = [
      modulo(validarFinancas(FINANCAS)!, FINANCAS_VAZIO, validarFinancas),
      modulo(PONTO_VAZIO, PONTO_VAZIO, validarPonto, () => {
        if (falhar) {
          falhar = false
          throw new Error('sem espaço')
        }
      }),
    ]
    expect(() => apagarTudo(modulos)).toThrow('sem espaço')
    expect(modulos[0]!.dados.obter()).toEqual(validarFinancas(FINANCAS))
  })
})
