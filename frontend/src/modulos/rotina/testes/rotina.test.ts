import { describe, expect, it } from 'vitest'
import { diasDoCalendario, semanaDoDia } from '../../../compartilhado/funcionalidades/tempo'
import { ficaramParaTras, momentoDa, pendentes, progresso, proximaOcorrencia, tarefasDoDia } from '../dominio/agenda'
import { constanciaPorTarefa, sequencia } from '../dominio/constancia'
import { adicionar, alternarSubtarefa, editar, excluir, marcar, mover } from '../dominio/edicao'
import { lembretesAtivos, resumoDaManha } from '../dominio/lembretes'
import { deslocar, distribuir } from '../dominio/linhaDoTempo'
import { alternarRotina, aplicarModelo, camposIniciais, criarRotina, ligada, MODELOS, removerRotina, tarefasDaRotina } from '../dominio/rotinas'
import { DADOS_INICIAIS, type Agenda, type CamposTarefa, type DadosRotina } from '../dominio/tipos'
import { validarDados } from '../validacao/validarDados'
import { validarNome } from '../validacao/validarNome'
import { validarTarefa, type FormularioTarefa } from '../validacao/validarTarefa'

const h = (horas: number, minutos = 0) => horas * 60 + minutos
const SEG = '2026-12-14'
const QUA = '2026-12-16'
const SEG2 = '2026-12-21'
const vazia: Agenda = { tarefas: [], situacoes: {}, subtarefasFeitas: {}, rotinas: [] }
const campos = (extra: Partial<CamposTarefa> = {}): CamposTarefa => ({
  ...camposIniciais('Academia', SEG), inicio: h(18), fim: h(19), diasSemana: [1, 3], ...extra,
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

  it('respeita a antecedência e a tarefa sem lembrete', () => {
    const preferencias = { ...dados.preferencias, antecedencia: 30 }
    expect(tipos(h(17, 30), { preferencias })).toEqual(['antes'])
    expect(tipos(h(18), adicionar(vazia, 'a', campos({ lembrar: false })))).toEqual([])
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
  const form: FormularioTarefa = {
    nome: 'Ler', data: QUA, inicio: '', fim: '', repetir: 'nunca', diasSemana: [], diaDoMes: '', intervalo: '',
    ultimoDia: '', categoriaId: null, rotinaId: null, lembrar: true, notas: '', subtarefas: [],
  }
  const erros = (extra: Partial<FormularioTarefa>) => {
    const r = validarTarefa({ ...form, ...extra })
    return r.ok ? [] : Object.keys(r.erros)
  }

  it('aponta o campo com problema', () => {
    expect(erros({})).toEqual([])
    expect(erros({ nome: '  ' })).toEqual(['nome'])
    expect(erros({ data: '2026-02-30' })).toEqual(['data'])
    expect(erros({ fim: '10:00' })).toEqual(['inicio'])
    expect(erros({ inicio: '10:00', fim: '09:00' })).toEqual(['fim'])
    expect(erros({ repetir: 'semanal' })).toEqual(['repetir'])
    expect(erros({ repetir: 'mensal', diaDoMes: '32' })).toEqual(['repetir'])
    expect(erros({ repetir: 'intervalo', intervalo: '0' })).toEqual(['repetir'])
    expect(erros({ repetir: 'intervalo', intervalo: '2', ultimoDia: SEG })).toEqual(['ultimoDia'])
  })

  it('lê os dados salvos e recusa os corrompidos', () => {
    const dados = { ...DADOS_INICIAIS, ...marcar(serie, 'a', QUA, 'concluida') }
    expect(validarDados(JSON.parse(JSON.stringify(dados)))).toEqual(dados)
    expect(validarDados({ tarefas: [{ id: 1 }] })).toBeNull()
  })

  it('lê saves de antes das categorias e rotinas sem perder nada', () => {
    const antiga = { id: 't', nome: 'Ler', data: SEG, inicio: 600, fim: null, diasSemana: [1], ate: null, excecoes: [QUA] }
    const lidos = validarDados({
      tarefas: [antiga],
      situacoes: { [SEG]: { t: 'concluida' } },
      preferencias: { naHora: false, antes: true, resumo: true },
      adiamentos: {},
      lembretesEnviados: [],
    })
    expect(lidos?.tarefas[0]).toEqual({ ...camposIniciais('Ler', SEG), ...antiga })
    expect(lidos?.situacoes).toEqual({ [SEG]: { t: 'concluida' } })
    expect(lidos?.preferencias).toEqual({ ...DADOS_INICIAIS.preferencias, naHora: false, resumo: true })
    expect(lidos?.categorias).toEqual(DADOS_INICIAIS.categorias)
    expect(validarDados({ tarefas: [{ ...antiga, cadencia: { tipo: 'anual' } }] })).toBeNull()
  })

  it('grava o último dia como parte da repetição', () => {
    const r = validarTarefa({ ...form, repetir: 'intervalo', intervalo: '2', ultimoDia: '2026-12-20' })
    const agenda = r.ok ? adicionar(vazia, 'x', r.campos) : vazia
    expect([QUA, '2026-12-17', '2026-12-20', '2026-12-22'].map((d) => nomes(agenda, d).length)).toEqual([1, 0, 1, 0])
  })

  it('não aceita nomes vazios ou repetidos', () => {
    const existentes = [{ id: 'a', nome: 'Saúde' }]
    expect(validarNome(' ', existentes)).not.toBeNull()
    expect(validarNome('saude', existentes)).not.toBeNull()
    expect(validarNome('Saude', existentes, 'a')).toBeNull()
  })
})

describe('outras repetições', () => {
  it('todo mês usa o último dia nos meses curtos', () => {
    const agenda = adicionar(vazia, 'm', { ...camposIniciais('Aluguel', '2027-01-31'), cadencia: { tipo: 'mensal', dia: 31 } })
    expect(['2027-01-31', '2027-02-28', '2027-03-28', '2027-03-31'].map((d) => nomes(agenda, d).length)).toEqual([1, 1, 0, 1])
    expect(proximaOcorrencia(agenda.tarefas[0]!, '2027-02-01')).toBe('2027-02-28')
  })

  it('o intervalo continua certo depois de editar no meio', () => {
    const cadencia = { tipo: 'intervalo' as const, dias: 3 }
    const agenda = adicionar(vazia, 'i', { ...camposIniciais('Regar', SEG), cadencia })
    const nova = editar(agenda, { id: 'i', data: '2026-12-20', escopo: 'diante' }, { ...camposIniciais('Regar plantas', '2026-12-20'), cadencia }, 'j')
    expect([SEG, '2026-12-17', '2026-12-20', '2026-12-21', '2026-12-23'].map((d) => nomes(nova, d)[0])).toEqual([
      'Regar', 'Regar', 'Regar plantas', undefined, 'Regar plantas',
    ])
  })
})

describe('mover e ficar para trás', () => {
  it('move só a ocorrência e leva as subtarefas concluídas', () => {
    const feita = alternarSubtarefa(marcar(serie, 'a', QUA, 'iniciada'), 'a', QUA, 's1')
    const nova = mover(feita, { id: 'a', de: QUA, para: '2026-12-17' }, 'b')
    expect([SEG, QUA, '2026-12-17', SEG2].map((d) => nomes(nova, d).length)).toEqual([1, 0, 1, 1])
    expect(tarefasDoDia(nova, '2026-12-17')[0]).toMatchObject({ situacao: null, feitas: ['s1'] })
    expect(tarefasDoDia(nova, '2026-12-24')).toEqual([])
  })

  it('mostra só avulsas sem conclusão, da mais recente para a mais antiga', () => {
    const avulsa = (agenda: Agenda, id: string, data: string) => adicionar(agenda, id, camposIniciais(id, data))
    const agenda = marcar(avulsa(avulsa(avulsa(serie, 'x', SEG), 'y', '2026-12-15'), 'z', SEG), 'z', SEG, 'concluida')
    const nomesAtrasados = (a: Agenda) => ficaramParaTras(a, QUA).map((o) => o.tarefa.nome)
    expect(nomesAtrasados(agenda)).toEqual(['y', 'x'])
    expect(nomesAtrasados(mover(agenda, { id: 'y', de: '2026-12-15', para: QUA }, 'n'))).toEqual(['x'])
    expect(nomesAtrasados(marcar(agenda, 'x', SEG, 'pulada'))).toEqual(['y'])
  })
})

describe('rotinas', () => {
  const base = adicionar(criarRotina(vazia, 'r', 'Treino'), 'a', campos({ rotinaId: 'r' }))

  it('desligar esconde de hoje em diante e religar traz de volta, sem mudar o passado', () => {
    const desligada = alternarRotina(base, 'r', QUA)
    expect(ligada(desligada.rotinas[0]!)).toBe(false)
    expect([SEG, QUA, SEG2].map((d) => nomes(desligada, d).length)).toEqual([1, 0, 0])
    const religada = alternarRotina(desligada, 'r', SEG2)
    expect([SEG, QUA, SEG2].map((d) => nomes(religada, d).length)).toEqual([1, 0, 1])
    expect(alternarRotina(desligada, 'r', QUA)).toEqual(base)
  })

  it('o que já foi concluído hoje continua aparecendo ao desligar', () => {
    expect(nomes(alternarRotina(marcar(base, 'a', QUA, 'concluida'), 'r', QUA), QUA)).toEqual(['Academia'])
  })

  it('excluir mantém ou encerra as tarefas, e preserva os dias passados', () => {
    const dias = (a: Agenda) => [SEG, QUA, SEG2].map((d) => nomes(a, d).length)
    expect(dias(removerRotina(base, 'r', QUA, false))).toEqual([1, 1, 1])
    expect(dias(removerRotina(base, 'r', QUA, true))).toEqual([1, 0, 0])
    const encerrada = editar(base, { id: 'a', data: SEG, escopo: 'diante' }, campos({ rotinaId: 'r', ate: '2026-12-15' }), 'b')
    expect(removerRotina(encerrada, 'r', QUA, true).tarefas[0]?.ate).toBe('2026-12-15')
  })

  it('modelo aproveita tarefas que já existem e não duplica', () => {
    const modelo = MODELOS[0]!
    let n = 0
    const id = () => `id${n++}`
    const antiga = adicionar(vazia, 'almoco', { ...camposIniciais('Almoço', SEG), diasSemana: [1, 2, 3, 4, 5] })
    const agenda = aplicarModelo(antiga, modelo, QUA, id)
    expect(agenda.tarefas.length).toBe(modelo.tarefas.length)
    expect(tarefasDaRotina(agenda, agenda.rotinas[0]!.id, QUA).length).toBe(modelo.tarefas.length)
    expect(aplicarModelo(agenda, modelo, QUA, id)).toEqual(agenda)
  })
})

describe('constância', () => {
  it('conta dias completos, ignora os vazios e não quebra com o dia de hoje', () => {
    const feita = marcar(marcar(serie, 'a', SEG, 'concluida'), 'a', QUA, 'concluida')
    expect(sequencia(feita, SEG2)).toBe(2)
    expect(sequencia(feita, '2026-12-22')).toBe(0)
    expect(sequencia(marcar(feita, 'a', SEG2, 'concluida'), SEG2)).toBe(3)
    expect(constanciaPorTarefa(feita, '2026-12-22')).toEqual([{ nome: 'Academia', total: 3, concluidas: 2 }])
    expect(pendentes(tarefasDoDia(feita, SEG2)).length).toBe(1)
  })
})

describe('linha do tempo', () => {
  const dia = (...horarios: [number, number | null][]) =>
    distribuir(
      tarefasDoDia(
        horarios.reduce((a, [inicio, fim], i) => adicionar(a, String(i), { ...camposIniciais(String(i), QUA), inicio, fim }), vazia),
        QUA,
      ),
    )

  it('põe lado a lado só o que se cruza', () => {
    const blocos = dia([h(9), h(10)], [h(9, 30), h(11)], [h(10), h(10, 30)], [h(14), null])
    expect(blocos.map((b) => [b.coluna, b.colunas, b.conflito])).toEqual([
      [0, 2, true], [1, 2, true], [0, 2, true], [0, 1, false],
    ])
    expect(dia([h(9), h(10)], [h(10), h(11)]).some((b) => b.conflito)).toBe(false)
    // Curtas demais para caber uma embaixo da outra, mas sem conflito.
    expect(dia([h(9), h(9, 5)], [h(9, 5), h(10)]).map((b) => [b.colunas, b.conflito])).toEqual([[2, false], [2, false]])
  })

  it('arrastar encaixa em 15 minutos e não sai do dia', () => {
    const [bloco] = dia([h(9), h(10)])
    expect(deslocar(bloco!, 22)).toEqual({ inicio: h(9, 15), fim: h(10, 15) })
    expect(deslocar(bloco!, -9999)).toEqual({ inicio: 0, fim: 60 })
    expect(deslocar(bloco!, 9999)).toEqual({ inicio: h(22, 45), fim: h(23, 45) })
  })
})
