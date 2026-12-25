import { describe, expect, it } from 'vitest'
import { diasDoCalendario, semanaDoDia } from '../../../compartilhado/funcionalidades/tempo'
import { buscarTarefas, momentoDa, progresso, progressoDoPeriodo, tarefasDoDia } from '../dominio/agenda'
import { adicionar, editar, excluir, marcar } from '../dominio/edicao'
import { lembretesAtivos, resumoDaManha } from '../dominio/lembretes'
import { MODELOS, tarefasQueFaltam } from '../dominio/modelos'
import { DADOS_INICIAIS, type Agenda, type CamposTarefa, type DadosRotina } from '../dominio/tipos'
import { validarDados } from '../validacao/validarDados'
import { validarTarefa } from '../validacao/validarTarefa'

const h = (horas: number, minutos = 0) => horas * 60 + minutos
const SEG = '2026-12-14'
const QUA = '2026-12-16'
const SEG2 = '2026-12-21'
const vazia: Agenda = { tarefas: [], situacoes: {} }
const campos = (extra: Partial<CamposTarefa> = {}): CamposTarefa => ({
  nome: 'Academia', data: SEG, inicio: h(18), fim: h(19), diasSemana: [1, 3], ...extra,
})
const nomes = (agenda: Agenda, dia: string) => tarefasDoDia(agenda, dia).map((o) => o.tarefa.nome)
const serie = adicionar(vazia, 'a', campos())

describe('calendário', () => {
  it('monta semanas completas começando na segunda', () => {
    expect(semanaDoDia('2026-12-20')[0]).toBe(SEG)
    const dias = diasDoCalendario('2026-12')
    expect([dias.length, dias[0], dias.at(-1)]).toEqual([35, '2026-11-30', '2027-01-03'])
    expect(diasDoCalendario('2027-02').length).toBe(28)
  })
})

describe('busca e progresso do período', () => {
  it('encontra sem acento e leva ao dia mais próximo', () => {
    let agenda = adicionar(serie, 'b', campos({ nome: 'Médico', data: '2026-12-01', diasSemana: [] }))
    agenda = adicionar(agenda, 'c', campos({ nome: 'Remédio', data: '2026-12-20', diasSemana: [] }))
    expect(buscarTarefas(agenda, 'medi', QUA).map((e) => e.data)).toEqual(['2026-12-20', '2026-12-01'])
    expect(buscarTarefas(agenda, 'acad', '2026-12-17')[0]!.data).toBe(SEG2)
    expect(buscarTarefas(agenda, ' ', QUA)).toEqual([])
  })

  it('conta só os dias até hoje', () => {
    const feita = marcar(serie, 'a', SEG, 'concluida')
    expect(progressoDoPeriodo(feita, semanaDoDia(SEG), SEG)).toEqual({ total: 1, concluidas: 1 })
    expect(progressoDoPeriodo(feita, semanaDoDia(SEG), QUA)).toEqual({ total: 2, concluidas: 1 })
  })
})

describe('repetição', () => {
  it('ocorre só nos dias escolhidos e a partir do início', () => {
    expect(nomes(serie, SEG)).toEqual(['Academia'])
    expect(nomes(serie, '2026-12-15')).toEqual([])
    expect(nomes(serie, '2026-12-09')).toEqual([])
    expect(nomes(serie, '2027-03-01')).toEqual(['Academia'])
  })

  it('editar só um dia não muda os outros e mantém a situação', () => {
    const feita = marcar(serie, 'a', QUA, 'concluida')
    const nova = editar(feita, { id: 'a', data: QUA, escopo: 'dia' }, campos({ nome: 'Corrida' }), 'b')
    expect([SEG, QUA, SEG2].map((d) => nomes(nova, d))).toEqual([['Academia'], ['Corrida'], ['Academia']])
    expect(tarefasDoDia(nova, QUA)[0]?.situacao).toBe('concluida')
  })

  it('editar deste dia em diante preserva o passado', () => {
    const feita = marcar(marcar(serie, 'a', SEG, 'concluida'), 'a', QUA, 'iniciada')
    const alvo = { id: 'a', data: QUA, escopo: 'diante' as const }
    const nova = editar(feita, alvo, campos({ nome: 'Corrida' }), 'b')
    expect([SEG, QUA, SEG2].map((d) => nomes(nova, d))).toEqual([['Academia'], ['Corrida'], ['Corrida']])
    expect(tarefasDoDia(nova, SEG)[0]?.situacao).toBe('concluida')
    expect(tarefasDoDia(nova, QUA)[0]?.situacao).toBe('iniciada')
  })

  it('editar desde o primeiro dia altera a própria tarefa', () => {
    const nova = editar(serie, { id: 'a', data: SEG, escopo: 'diante' }, campos({ nome: 'Corrida' }), 'b')
    expect(nova.tarefas.map((t) => t.id)).toEqual(['a'])
    expect(nomes(nova, SEG2)).toEqual(['Corrida'])
  })

  it('excluir respeita o alcance escolhido', () => {
    const dia = excluir(serie, { id: 'a', data: QUA, escopo: 'dia' })
    expect([SEG, QUA, SEG2].map((d) => nomes(dia, d).length)).toEqual([1, 0, 1])
    const diante = excluir(serie, { id: 'a', data: QUA, escopo: 'diante' })
    expect([SEG, QUA, SEG2].map((d) => nomes(diante, d).length)).toEqual([1, 0, 0])
    expect(excluir(serie, { id: 'a', data: SEG, escopo: 'diante' }).tarefas).toEqual([])
  })
})

describe('situação', () => {
  it('muda conforme o horário', () => {
    const [o] = tarefasDoDia(serie, QUA)
    const em = (dia: string, minutos: number) => momentoDa(o!, { dia, minutos })
    expect(em(QUA, h(17))).toBe('a-fazer')
    expect(em(QUA, h(18))).toBe('agora')
    expect(em(QUA, h(19))).toBe('atrasada')
    expect(em('2026-12-17', h(8))).toBe('nao-feita')
  })

  it('tarefa pulada não conta no progresso', () => {
    const agenda = marcar(adicionar(serie, 'b', campos({ nome: 'Ler', inicio: null, fim: null })), 'b', QUA, 'pulada')
    expect(progresso(tarefasDoDia(agenda, QUA))).toEqual({ total: 1, concluidas: 0 })
  })
})

describe('lembretes', () => {
  const dados: DadosRotina = { ...DADOS_INICIAIS, ...serie }
  const tipos = (minutos: number, extra: Partial<DadosRotina> = {}) =>
    lembretesAtivos({ ...dados, ...extra }, { dia: QUA, minutos }).map((l) => l.tipo)

  it('avisa antes e na hora, e para quando a tarefa termina', () => {
    expect([h(17, 49), h(17, 50), h(18), h(18, 59), h(19)].map((m) => tipos(m))).toEqual([
      [], ['antes'], ['hora'], ['hora'], [],
    ])
  })

  it('adiar esconde e depois avisa de novo, mesmo após o fim', () => {
    const chave = lembretesAtivos(dados, { dia: QUA, minutos: h(18) })[0]!.chave
    const adiamentos = { [chave]: h(19, 5) }
    expect(tipos(h(18, 30), { adiamentos })).toEqual([])
    expect(tipos(h(19, 5), { adiamentos })).toEqual(['hora'])
  })

  it('não avisa depois de iniciar, concluir ou pular', () => {
    expect(tipos(h(18), marcar(serie, 'a', QUA, 'iniciada'))).toEqual([])
  })

  it('resumo só pela manhã e se estiver ligado', () => {
    const ligado = { ...dados, preferencias: { ...dados.preferencias, resumo: true } }
    expect(resumoDaManha(dados, { dia: QUA, minutos: h(8) })).toBeNull()
    expect(resumoDaManha(ligado, { dia: QUA, minutos: h(8) })?.nomes).toEqual(['Academia'])
    expect(resumoDaManha(ligado, { dia: QUA, minutos: h(13) })).toBeNull()
  })
})

describe('validação e rotinas prontas', () => {
  const form = { nome: 'Ler', data: QUA, inicio: '', fim: '', diasSemana: [] as number[] }
  const erros = (extra: object) => {
    const r = validarTarefa({ ...form, ...extra })
    return r.ok ? [] : Object.keys(r.erros)
  }

  it('aponta o campo com problema', () => {
    expect(erros({})).toEqual([])
    expect(erros({ nome: '  ' })).toEqual(['nome'])
    expect(erros({ data: '2026-02-30' })).toEqual(['data'])
    expect(erros({ fim: '10:00' })).toEqual(['inicio'])
    expect(erros({ inicio: '10:00', fim: '09:00' })).toEqual(['fim'])
  })

  it('lê os dados salvos e recusa os corrompidos', () => {
    const dados = { ...DADOS_INICIAIS, ...marcar(serie, 'a', QUA, 'concluida') }
    expect(validarDados(JSON.parse(JSON.stringify(dados)))).toEqual(dados)
    expect(validarDados({ tarefas: [{ id: 1 }] })).toBeNull()
  })

  it('aplicar a mesma rotina duas vezes não duplica', () => {
    const modelo = MODELOS[0]!
    const novas = tarefasQueFaltam(modelo, [], QUA)
    const agenda = novas.reduce((a, c, i) => adicionar(a, String(i), c), vazia)
    expect(novas.length).toBe(modelo.tarefas.length)
    expect(tarefasQueFaltam(modelo, agenda.tarefas, QUA)).toEqual([])
  })
})
