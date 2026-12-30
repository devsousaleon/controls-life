import type { DatasDoCartao } from '../dominio/tipos'

export type ErrosDatas = Partial<Record<keyof DatasDoCartao, string>>

export type ResultadoDatas = { ok: true; datas: DatasDoCartao } | { ok: false; erros: ErrosDatas }

const MENSAGEM = 'Informe um dia de 1 a 31.'

function lerDia(texto: string): number | null {
  const dia = /^\d{1,2}$/.test(texto.trim()) ? Number(texto) : 0
  return dia >= 1 && dia <= 31 ? dia : null
}

export function validarDatasDoCartao(form: Record<keyof DatasDoCartao, string>): ResultadoDatas {
  const fechamento = lerDia(form.fechamento)
  const vencimento = lerDia(form.vencimento)
  if (fechamento !== null && vencimento !== null) return { ok: true, datas: { fechamento, vencimento } }
  return {
    ok: false,
    erros: {
      ...(fechamento === null && { fechamento: MENSAGEM }),
      ...(vencimento === null && { vencimento: MENSAGEM }),
    },
  }
}
