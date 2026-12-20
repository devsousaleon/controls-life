/** Horários são guardados em minutos desde a meia-noite; dias, como "AAAA-MM-DD". */
const dois = (n: number) => String(n).padStart(2, '0')

export function formatarHorario(minutos: number): string {
  const m = minutos % 1440
  return `${dois(Math.floor(m / 60))}:${dois(m % 60)}`
}

export function lerHorario(texto: string): number | null {
  const partes = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(texto)
  return partes ? Number(partes[1]) * 60 + Number(partes[2]) : null
}

export function formatarDuracao(minutos: number): string {
  return `${Math.floor(minutos / 60)}h${dois(minutos % 60)}`
}

export function formatarSaldo(minutos: number): string {
  const sinal = minutos > 0 ? '+' : minutos < 0 ? '−' : ''
  return sinal + formatarDuracao(Math.abs(minutos))
}

export function chaveDoDia(data: Date): string {
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`
}

export function dataDaChave(chave: string): Date {
  const [ano = 0, mes = 1, dia = 1] = chave.split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}

export function diaValido(chave: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(chave) && chaveDoDia(dataDaChave(chave)) === chave
}

/** Formata um dia em português, com a primeira letra maiúscula. */
export function formatarData(data: Date, opcoes: Intl.DateTimeFormatOptions): string {
  const texto = new Intl.DateTimeFormat('pt-BR', opcoes).format(data)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function somarDias(chave: string, quantidade: number): string {
  const data = dataDaChave(chave)
  data.setDate(data.getDate() + quantidade)
  return chaveDoDia(data)
}

/** Soma meses a um mês no formato "AAAA-MM". */
export function somarMeses(mes: string, quantidade: number): string {
  const data = dataDaChave(`${mes}-01`)
  data.setMonth(data.getMonth() + quantidade)
  return chaveDoDia(data).slice(0, 7)
}

/** Dia da semana, de 0 (domingo) a 6 (sábado). */
export const diaDaSemana = (chave: string): number => dataDaChave(chave).getDay()

/** Os sete dias da semana que contém o dia, começando na segunda. */
export function semanaDoDia(chave: string): string[] {
  const segunda = somarDias(chave, -((diaDaSemana(chave) + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => somarDias(segunda, i))
}

/** Semanas completas que cobrem o mês "AAAA-MM", da primeira segunda ao último domingo. */
export function diasDoCalendario(mes: string): string[] {
  const dias: string[] = []
  let semana = semanaDoDia(`${mes}-01`)
  while (semana.some((dia) => dia.startsWith(mes))) {
    dias.push(...semana)
    semana = semana.map((dia) => somarDias(dia, 7))
  }
  return dias
}
