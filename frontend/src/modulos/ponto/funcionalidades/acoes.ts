import { novoId } from '../../../compartilhado/funcionalidades/novoId'
import { mostrarRetorno } from '../../../compartilhado/funcionalidades/retorno'
import { tentarSalvar } from '../../../compartilhado/funcionalidades/tentarSalvar'
import { formatarHorario, somarDias } from '../../../compartilhado/funcionalidades/tempo'
import type { Agora } from '../../../compartilhado/funcionalidades/useAgora'
import { pontoStore } from '../composicao'
import { pausaAberta, turnoAtual } from '../dominio/jornada'
import type { Compensacao, DiaDePonto, Jornada } from '../dominio/tipos'
import { NOMES } from './textos'

const ESPERE = 'Você acabou de bater o ponto. Espere um minuto para registrar o próximo.'

/** Grava ou remove um dia e oferece desfazer. Devolve false se não foi possível salvar. */
export function salvarDia(data: string, dia: DiaDePonto | null): boolean {
  const anterior = pontoStore.obter().dias[data] ?? null
  if (!tentarSalvar(() => pontoStore.salvarDia(data, dia))) return false
  mostrarRetorno(dia ? 'Registro salvo.' : 'Registro excluído.', () =>
    pontoStore.salvarDia(data, anterior),
  )
  return true
}

/** Marca um período, como as férias. Dias com batidas não são alterados. */
export function salvarPeriodo(de: string, ate: string, dia: DiaDePonto): boolean {
  const { dias } = pontoStore.obter()
  const novos: Record<string, DiaDePonto> = {}
  const anteriores: Record<string, DiaDePonto | null> = {}
  for (let data = de; data <= ate; data = somarDias(data, 1)) {
    if (dias[data]?.entrada !== undefined) continue
    novos[data] = dia
    anteriores[data] = dias[data] ?? null
  }
  if (!tentarSalvar(() => pontoStore.salvarDias(novos))) return false
  const total = Object.keys(novos).length
  mostrarRetorno(total === 1 ? '1 dia marcado.' : `${total} dias marcados.`, () =>
    pontoStore.salvarDias(anteriores),
  )
  return true
}

/** Executa uma batida e oferece desfazer. Devolve a mensagem do que aconteceu. */
function registrar(agora: Agora, bater: () => string | null): string | null {
  const { data, dia } = turnoAtual(pontoStore.obter(), agora)
  const anterior = dia.entrada === undefined && !dia.tipo ? null : dia
  let feito = null as string | null
  if (!tentarSalvar(() => void (feito = bater()))) return null
  if (!feito) {
    mostrarRetorno(ESPERE)
    return ESPERE
  }
  const mensagem = `${feito}: ${formatarHorario(agora.minutos)}`
  mostrarRetorno(mensagem, () => pontoStore.salvarDia(data, anterior))
  return mensagem
}

export const alternarPausa = (agora: Agora) =>
  registrar(agora, () => {
    const feito = pontoStore.alternarPausa(agora)
    return feito && (feito === 'inicio' ? 'Pausa iniciada' : 'Pausa encerrada')
  })

/** Registra a próxima batida. Durante uma pausa, ela é a volta ao trabalho. */
export function baterPonto(agora: Agora, semAlmoco = false): string | null {
  if (pausaAberta(turnoAtual(pontoStore.obter(), agora).dia)) return alternarPausa(agora)
  return registrar(agora, () => {
    const etapa = pontoStore.registrar(agora, semAlmoco)
    return etapa && NOMES[etapa]
  })
}

function mudarJornadas(mudar: () => void, mensagem: string): boolean {
  const { jornadas } = pontoStore.obter()
  if (!tentarSalvar(mudar)) return false
  mostrarRetorno(mensagem, () => pontoStore.definirJornadas(jornadas))
  return true
}

export const salvarJornada = (jornada: Jornada) =>
  mudarJornadas(() => pontoStore.salvarJornada(jornada), 'Jornada salva.')

export function definirSaldoInicial(inicial: number): boolean {
  const anterior = pontoStore.obter().banco.inicial
  if (!tentarSalvar(() => pontoStore.definirSaldoInicial(inicial))) return false
  mostrarRetorno('Saldo inicial salvo.', () => pontoStore.definirSaldoInicial(anterior))
  return true
}

export function adicionarCompensacao(dados: Omit<Compensacao, 'id'>): boolean {
  const nova = { ...dados, id: novoId() }
  if (!tentarSalvar(() => pontoStore.adicionarCompensacao(nova))) return false
  mostrarRetorno('Horas descontadas do banco.', () => pontoStore.removerCompensacao(nova.id))
  return true
}

export function removerCompensacao(compensacao: Compensacao) {
  if (!tentarSalvar(() => pontoStore.removerCompensacao(compensacao.id))) return
  mostrarRetorno('Compensação excluída.', () => pontoStore.adicionarCompensacao(compensacao))
}
