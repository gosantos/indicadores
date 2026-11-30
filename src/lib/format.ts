const cache = new Map<number, Intl.NumberFormat>()

export function fmt(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  let f = cache.get(digits)
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits })
    cache.set(digits, f)
  }
  return f.format(value)
}

export function withUnit(value: number | null | undefined, unit: string | null, digits = 2): string {
  const text = fmt(value, digits)
  return unit && text !== '—' ? `${text} ${unit}` : text
}

export function fmtDate(sqliteDate: string): string {
  // SQLite datetime('now') is UTC without a zone marker.
  const d = new Date(sqliteDate.replace(' ', 'T') + 'Z')
  return Number.isNaN(d.getTime())
    ? sqliteDate
    : d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
