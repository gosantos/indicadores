import { CATALOG } from '#/lib/catalog'
import type { Point } from '#/lib/finance'
import { compound, monthKey, realRate, rolling12, shiftMonths, yearToDate } from '#/lib/finance'
import { db } from './db.server'
import listSeries from './list_series.sql'
import getSeries from './get_series.sql'
import seriesPoints from './series_points.sql'
import seriesMonthly from './series_monthly.sql'
import seriesYearly from './series_yearly.sql'
import health from './health.sql'
import { refreshIfStale } from './sync.server'

export type Range = '1a' | '5a' | '10a' | 'tudo'
export const RANGES: Range[] = ['1a', '5a', '10a', 'tudo']
const RANGE_MONTHS: Record<Range, number | null> = { '1a': 12, '5a': 60, '10a': 120, tudo: null }

type SeriesRow = Awaited<ReturnType<typeof getSeries.run>> & {}

async function points(series: { id: number; frequency: string }, from: string, monthlyForDaily: boolean): Promise<Point[]> {
  const query = series.frequency === 'daily' && monthlyForDaily ? seriesMonthly : seriesPoints
  return query.run(db, { series_id: series.id, from })
}

function latestAndPrevious(ps: readonly Point[]) {
  return { latest: ps.at(-1) ?? null, previous: ps.at(-2) ?? null }
}

async function bySlug(slug: string): Promise<SeriesRow | null> {
  return getSeries.run(db, { slug })
}

export async function dashboard() {
  await refreshIfStale()
  const all = await listSeries.run(db)
  const since = shiftMonths(new Date().toISOString(), -25)

  const rows = await Promise.all(
    all.map(async (s) => {
      const spark = await points(s, since, true)
      const recent = await seriesPoints.run(db, { series_id: s.id, from: shiftMonths(new Date().toISOString(), -14) })
      const { latest, previous } = latestAndPrevious(recent)
      const yearAgo = recent.find((p) => p.date >= shiftMonths(latest?.date ?? since, -12))
      return {
        slug: s.slug,
        name: s.name,
        short_name: s.short_name,
        unit: s.unit,
        kind: s.kind,
        frequency: s.frequency,
        color: s.color,
        latest,
        previous,
        yearAgo: yearAgo ?? null,
        spark: spark.map((p) => p.value),
      }
    }),
  )

  const find = (slug: string) => rows.find((r) => r.slug === slug)
  const ipcaMonthly = await seriesPoints.run(db, { series_id: idOf(all, 'ipca'), from: `${new Date().getUTCFullYear() - 1}-01-01` })
  const ipca12 = find('ipca-12m')?.latest ?? null
  const selic = find('selic')?.latest ?? null
  const dolar = find('dolar')

  return {
    rows,
    syncedAt: all.map((s) => s.synced_at).filter(Boolean).sort().at(0) ?? null,
    facts: {
      ipca12,
      selic,
      real: ipca12 && selic ? realRate(selic.value, ipca12.value) : null,
      ipcaYtd: yearToDate(ipcaMonthly),
      dolar: dolar?.latest ?? null,
      dolarYear: dolar?.latest && dolar.yearAgo ? (dolar.latest.value / dolar.yearAgo.value - 1) * 100 : null,
    },
  }
}

function idOf(all: { id: number; slug: string }[], slug: string): number {
  const found = all.find((s) => s.slug === slug)
  if (!found) throw new Error(`Series ${slug} is missing`)
  return found.id
}

export async function seriesDetail(slug: string, range: Range) {
  await refreshIfStale()
  const s = await bySlug(slug)
  if (!s) return null
  const months = RANGE_MONTHS[range]
  const from = months === null ? '0000-01-01' : shiftMonths(new Date().toISOString(), -months)
  const longRange = months === null || months > 24
  const [chart, yearly, last13] = await Promise.all([
    points(s, from, longRange),
    seriesYearly.run(db, { series_id: s.id }),
    seriesPoints.run(db, { series_id: s.id, from: shiftMonths(new Date().toISOString(), -14) }),
  ])
  const all = s.kind === 'monthly_rate' ? await seriesPoints.run(db, { series_id: s.id, from: '0000-01-01' }) : []
  const { latest, previous } = latestAndPrevious(last13)

  // For monthly rates: the yearly table shows the compounded change of each year.
  const yearlyRows = yearly.map((y) => {
    const inYear = all.filter((p) => p.date.startsWith(y.year))
    return { ...y, accumulated: s.kind === 'monthly_rate' ? compound(inYear.map((p) => p.value)) : null }
  })

  const values = chart.map((p) => p.value)
  return {
    series: s,
    range,
    latest,
    previous,
    chart,
    accumulatedInRange: s.kind === 'monthly_rate' ? compound(values) : null,
    changeInRange: s.kind === 'level' && chart.length > 1 ? (values[values.length - 1] / values[0] - 1) * 100 : null,
    rolling12: s.kind === 'monthly_rate' ? rolling12(all).filter((p) => p.date >= from) : [],
    low: chart.reduce<Point | null>((m, p) => (!m || p.value < m.value ? p : m), null),
    high: chart.reduce<Point | null>((m, p) => (!m || p.value > m.value ? p : m), null),
    yearly: yearlyRows,
  }
}

export const CORRECTION_INDEXES = ['ipca', 'igpm', 'cdi'] as const
export type CorrectionIndex = (typeof CORRECTION_INDEXES)[number]

export async function correctionData() {
  await refreshIfStale()
  const all = await listSeries.run(db)
  const out: Partial<Record<CorrectionIndex, { name: string; color: string; first: string; last: string; rates: Point[] }>> = {}
  for (const slug of CORRECTION_INDEXES) {
    const s = all.find((x) => x.slug === slug)
    if (!s) continue
    const rates = await seriesPoints.run(db, { series_id: s.id, from: '0000-01-01' })
    out[slug] = {
      name: s.short_name.replace(' no mês', ''),
      color: s.color,
      first: monthKey(rates[0]?.date ?? '2000-01'),
      last: monthKey(rates.at(-1)?.date ?? '2000-01'),
      rates,
    }
  }
  return out
}

export async function realRateHistory() {
  await refreshIfStale()
  const all = await listSeries.run(db)
  const selic = await seriesMonthly.run(db, { series_id: idOf(all, 'selic'), from: '0000-01-01' })
  const ipca12 = await seriesPoints.run(db, { series_id: idOf(all, 'ipca-12m'), from: '0000-01-01' })
  const byMonth = new Map(ipca12.map((p) => [monthKey(p.date), p.value]))
  const rows = selic
    .map((p) => {
      const inflation = byMonth.get(monthKey(p.date))
      return inflation === undefined
        ? null
        : { date: `${monthKey(p.date)}-01`, selic: p.value, ipca12: inflation, real: realRate(p.value, inflation) }
    })
    .filter((r) => r !== null)
  return { rows, catalog: CATALOG.filter((c) => c.slug === 'selic' || c.slug === 'ipca-12m') }
}

export async function sources() {
  const all = await listSeries.run(db)
  return all
}

export async function checkHealth() {
  const started = performance.now()
  await health.run(db)
  return { dbMs: Math.round((performance.now() - started) * 100) / 100 }
}
