const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MONTHS_LONG = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

const numberFormats = new Map<string, Intl.NumberFormat>()

function nf(min: number, max: number, sign = false): Intl.NumberFormat {
  const key = `${min}:${max}:${sign}`
  let f = numberFormats.get(key)
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: min,
      maximumFractionDigits: max,
      signDisplay: sign ? 'exceptZero' : 'auto',
    })
    numberFormats.set(key, f)
  }
  return f
}

export function num(value: number | null | undefined, digits = 2, sign = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '–'
  return nf(digits, digits, sign).format(value)
}

export function pct(value: number | null | undefined, digits = 2, sign = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '–'
  return `${nf(digits, digits, sign).format(value)}%`
}

export function brl(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '–'
  return `R$ ${nf(digits, digits).format(value)}`
}

/** Value in the series' own unit. */
export function inUnit(value: number | null | undefined, unit: string): string {
  if (unit === 'R$') return brl(value, 4)
  if (unit === '% a.a.') return `${pct(value)} ao ano`
  return pct(value)
}

/** "out/2026" */
export function monthShort(iso: string): string {
  return `${MONTHS[Number(iso.slice(5, 7)) - 1]}/${iso.slice(0, 4)}`
}

/** "outubro de 2026" */
export function monthLong(iso: string): string {
  return `${MONTHS_LONG[Number(iso.slice(5, 7)) - 1]} de ${iso.slice(0, 4)}`
}

/** "27 de novembro de 2026" */
export function dayLong(iso: string): string {
  return `${Number(iso.slice(8, 10))} de ${monthLong(iso)}`
}

/** Date in the series' own granularity. */
export function periodLabel(iso: string, frequency: 'daily' | 'monthly'): string {
  return frequency === 'monthly' ? monthLong(iso) : dayLong(iso)
}
