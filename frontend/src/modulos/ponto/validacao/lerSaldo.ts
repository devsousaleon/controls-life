/** Lê horas como "10:30", "10h30", "-2h" ou "8" e devolve minutos, ou null se não entender. */
export function lerSaldo(texto: string): number | null {
  const partes = /^([+\-−]?)\s*(\d{1,4})(?:\s*[:h]\s*([0-5]\d)?)?$/i.exec(texto.trim())
  if (!partes) return null
  const minutos = Number(partes[2]) * 60 + Number(partes[3] ?? 0)
  return minutos === 0 ? 0 : partes[1] === '-' || partes[1] === '−' ? -minutos : minutos
}
