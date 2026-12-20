import { diaValido } from '../../../compartilhado/funcionalidades/tempo'
import { ehHorario, ehObjeto, textos } from '../../../compartilhado/funcionalidades/tipos'
import { DADOS_INICIAIS, ETAPAS, type DadosPonto, type DiaDePonto } from '../dominio/tipos'

function validarBatidas(valor: unknown): DiaDePonto | null {
  if (!ehObjeto(valor)) return null
  const dia: DiaDePonto = {}
  let anterior = -1
  for (const etapa of ETAPAS) {
    const horario = valor[etapa]
    if (horario === undefined) break
    if (!ehHorario(horario) || horario <= anterior) return null
    dia[etapa] = anterior = horario
  }
  return dia.entrada === undefined ? null : dia
}

/** Confere os dados lidos do armazenamento. Devolve null se algum registro estiver corrompido. */
export function validarDados(valor: unknown): DadosPonto | null {
  if (!ehObjeto(valor) || !ehObjeto(valor.dias)) return null

  const dias: DadosPonto['dias'] = {}
  for (const [data, batidas] of Object.entries(valor.dias)) {
    const dia = validarBatidas(batidas)
    if (!diaValido(data) || !dia) return null
    dias[data] = dia
  }

  const { preferencias: p, adiamento: a, avisosEnviados: enviados } = valor
  const padrao = DADOS_INICIAIS.preferencias
  return {
    dias,
    preferencias: {
      naHora: ehObjeto(p) && typeof p.naHora === 'boolean' ? p.naHora : padrao.naHora,
      antes: ehObjeto(p) && typeof p.antes === 'boolean' ? p.antes : padrao.antes,
    },
    adiamento:
      ehObjeto(a) && typeof a.chave === 'string' && typeof a.ate === 'number'
        ? { chave: a.chave, ate: a.ate }
        : null,
    avisosEnviados: textos(enviados),
  }
}
