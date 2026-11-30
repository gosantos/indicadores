export type Point = { date: string; value: number }

/** Compounds monthly rates given in percent. Returns the total change in percent. */
export function compound(ratesPct: readonly number[]): number {
  let factor = 1
  for (const r of ratesPct) factor *= 1 + r / 100
  return (factor - 1) * 100
}

/** Real rate in percent from a nominal rate and inflation, both in percent: (1 + n) / (1 + i) - 1. */
export function realRate(nominalPct: number, inflationPct: number): number {
  return ((1 + nominalPct / 100) / (1 + inflationPct / 100) - 1) * 100
}

export const monthKey = (date: string) => date.slice(0, 7)

/** Monthly rates whose month is between from and to (YYYY-MM), inclusive. */
export function ratesBetween(points: readonly Point[], from: string, to: string): Point[] {
  return points.filter((p) => monthKey(p.date) >= from && monthKey(p.date) <= to)
}

/** Rolling 12-month compounding of monthly rates. */
export function rolling12(points: readonly Point[]): Point[] {
  const out: Point[] = []
  for (let i = 11; i < points.length; i++) {
    out.push({ date: points[i].date, value: compound(points.slice(i - 11, i + 1).map((p) => p.value)) })
  }
  return out
}

/** Year-to-date compounding of the latest year present in the series. */
export function yearToDate(points: readonly Point[]): { year: string; value: number; months: number } | null {
  const last = points.at(-1)
  if (!last) return null
  const year = last.date.slice(0, 4)
  const months = points.filter((p) => p.date.startsWith(year))
  return { year, value: compound(months.map((p) => p.value)), months: months.length }
}

export function changePct(from: number, to: number): number {
  return (to / from - 1) * 100
}

/** Point at or just before the given ISO date. */
export function pointAtOrBefore(points: readonly Point[], date: string): Point | undefined {
  let found: Point | undefined
  for (const p of points) {
    if (p.date > date) break
    found = p
  }
  return found
}

export function shiftMonths(iso: string, months: number): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + months)
  return d.toISOString().slice(0, 10)
}

/** Corrects an amount by the monthly rates from the start of `from` to the end of `to` (YYYY-MM, inclusive). */
export function correct(rates: readonly Point[], from: string, to: string, amount: number) {
  const used = ratesBetween(rates, from, to)
  const totalPct = compound(used.map((p) => p.value))
  return { months: used.length, totalPct, result: amount * (1 + totalPct / 100) }
}
