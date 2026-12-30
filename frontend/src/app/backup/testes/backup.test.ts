import { describe, expect, it } from 'vitest'
import { criarDadosDoModulo } from '../../../compartilhado/funcionalidades/dadosDoModulo'
import { validarDados as validarFinancas } from '../../../modulos/financas/validacao/validarDados'
import { DADOS_INICIAIS as PONTO_VAZIO } from '../../../modulos/ponto/dominio/tipos'
import { validarDados as validarPonto } from '../../../modulos/ponto/validacao/validarDados'
import { validarDados as validarRotina } from '../../../modulos/rotina/validacao/validarDados'
import { aplicarBackup, gerarBackup } from '../funcionalidades/backup'
import { validarBackup, type ModuloComDados } from '../validacao/validarBackup'

const FINANCAS = {
  inicial: { caixa: 100, investido: 200 },
  lancamentos: [
    { id: 'a', tipo: 'gasto', pagamento: 'conta', nome: 'Pão', valor: 590, categoria: 'Mercado', data: '2026-12-16', observacao: '', fixoId: null },
  ],
  fixos: [],
  categorias: { gasto: ['Pets', 'Outros'], ganho: ['Outros'], investimento: ['Outros'], resgate: ['Outros'], fatura: ['Outros'] },
  cartao: { fechamento: 3, vencimento: 10 },
  limites: { Pets: 20000 },
  avisos: [],
}
const ROTINA = {
  tarefas: [{ id: 't', nome: 'Ler', data: '2026-12-16', inicio: 600, fim: null, diasSemana: [1], ate: '2027-01-01', excecoes: [],
    cadencia: null, categoriaId: 'c', rotinaId: 'r', lembrar: false, notas: 'Capítulo 2', subtarefas: [{ id: 's', nome: 'Resumo' }] }],
  situacoes: { '2026-12-16': { t: 'concluida' } },
  subtarefasFeitas: { '2026-12-16': { t: ['s'] } },
  rotinas: [{ id: 'r', nome: 'Noite', pausas: [{ de: '2026-12-20', ate: null }], removida: false }],
  categorias: [{ id: 'c', nome: 'Lazer', cor: 'rosa' }],
  preferencias: { naHora: true, antes: false, resumo: true, antecedencia: 15, adiar: 5, horaResumo: 390 },
  adiamentos: {},
  lembretesEnviados: [],
}
const PONTO = {
  dias: { '2026-12-16': { entrada: 482, almoco: 722, pausas: [{ inicio: 540, fim: 550 }], manuais: ['almoco'] } },
  jornadas: PONTO_VAZIO.jornadas,
  banco: { inicial: -60, compensacoes: [{ id: 'c', data: '2026-12-10', minutos: 120, tipo: 'compensada' }] },
  preferencias: { naHora: true, antes: false, entrada: true, antecedencia: 10, adiar: 15 },
  adiamento: null,
  avisosEnviados: [],
}

function sistema([financas, rotina, ponto]: [unknown, unknown, unknown], aoGravarPonto = () => {}) {
  function modulo<T extends object>(id: string, valor: unknown, validar: (v: unknown) => T | null, antes = () => {}) {
    let atual = validar(valor)!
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
    return { id, nome: id, dados } satisfies ModuloComDados
  }
  return [
    modulo('financas', financas, validarFinancas),
    modulo('rotina', rotina, validarRotina),
    modulo('ponto', ponto, validarPonto, aoGravarPonto),
  ]
}
const cheio = () => sistema([FINANCAS, ROTINA, PONTO])
const vazio = (aoGravarPonto?: () => void) =>
  sistema(
    [{ inicial: { caixa: 0, investido: 0 }, lancamentos: [], fixos: [] }, { tarefas: [] }, { dias: {} }],
    aoGravarPonto,
  )
const estado = (modulos: ModuloComDados[]) => modulos.map((m) => m.dados.obter())
const texto = () => gerarBackup(cheio(), new Date('2026-12-16T15:00:00Z'))

function ler(conteudo: string, modulos: ModuloComDados[]) {
  const resultado = validarBackup(conteudo, modulos)
  if (!resultado.ok) throw new Error(resultado.erro)
  return resultado.backup
}

describe('backup', () => {
  it('salva e restaura os três módulos sem perder nada, e desfaz', () => {
    const modulos = vazio()
    const antes = estado(modulos)
    const desfazer = aplicarBackup(ler(texto(), modulos), modulos)
    expect(estado(modulos)).toEqual([FINANCAS, ROTINA, PONTO])
    desfazer()
    expect(estado(modulos)).toEqual(antes)
  })

  it('volta tudo ao que era se uma gravação falhar', () => {
    let falhar = true
    const modulos = vazio(() => {
      if (falhar) {
        falhar = false
        throw new Error('sem espaço')
      }
    })
    const antes = estado(modulos)
    expect(() => aplicarBackup(ler(texto(), modulos), modulos)).toThrow('sem espaço')
    expect(estado(modulos)).toEqual(antes)
  })

  it('não altera módulos que não estão no arquivo', () => {
    const parcial = JSON.parse(texto())
    delete parcial.modulos.ponto
    const modulos = cheio()
    expect(ler(JSON.stringify(parcial), modulos).itens.map((i) => i.id)).toEqual(['financas', 'rotina'])
  })

  it('recusa arquivos inválidos', () => {
    const com = (mudanca: object) => JSON.stringify({ ...JSON.parse(texto()), ...mudanca })
    const casos = [
      'oi', 'null', '[]', '{}', com({ app: 'outro' }), com({ versao: 2 }), com({ versao: undefined }),
      com({ criadoEm: 'ontem' }), com({ modulos: {} }), com({ modulos: { financas: FINANCAS, ponto: { dias: { x: 1 } } } }),
    ]
    for (const caso of casos) expect(validarBackup(caso, cheio()).ok, caso).toBe(false)
  })
})
