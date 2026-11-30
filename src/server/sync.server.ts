import { z } from 'zod'
import { CATALOG, START_DATE } from '#/lib/catalog'
import { db, transaction } from './db.server'
import lastDate from './last_date.sql'
import listSeries from './list_series.sql'
import markSynced from './mark_synced.sql'
import upsertObservation from './upsert_observation.sql'
import upsertSeries from './upsert_series.sql'

const STALE_MS = 6 * 60 * 60 * 1000
// SGS answers at most 10 years per request for daily series.
const WINDOW_YEARS = 9

const SgsResponse = z.array(z.object({ data: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/), valor: z.string() }))
type SgsRow = z.infer<typeof SgsResponse>[number]

function toBr(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

function toIso(br: string): string {
  const [d, m, y] = br.split('/')
  return `${y}-${m}-${d}`
}

function addYears(iso: string, years: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCFullYear(d.getUTCFullYear() + years)
  return d.toISOString().slice(0, 10)
}

async function fetchWindow(code: number, from: string, to: string): Promise<SgsRow[]> {
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados?formato=json&dataInicial=${toBr(from)}&dataFinal=${toBr(to)}`
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(30_000) })
    // SGS answers 404 when a window has no data.
    if (res.status === 404) return []
    if (res.ok) {
      return SgsResponse.parse(await res.json())
    }
    if (attempt >= 3) throw new Error(`SGS ${code}: HTTP ${res.status}`)
    await new Promise((r) => setTimeout(r, 1000 * attempt))
  }
}

export function ensureCatalog(): void {
  transaction(() => {
    for (const [position, def] of CATALOG.entries()) upsertSeries.runSync(db, { ...def, position })
  })
}

/** Downloads what is missing since the last stored date (and re-reads the last month, which SGS may revise). */
export async function syncSeries(slug: string): Promise<{ slug: string; added: number }> {
  const def = CATALOG.find((d) => d.slug === slug)
  if (!def) throw new Error(`Unknown series ${slug}`)
  const { id } = upsertSeries.runSync(db, { ...def, position: CATALOG.indexOf(def) })
  const { last_date } = lastDate.runSync(db, { series_id: id })
  const today = new Date().toISOString().slice(0, 10)
  let from = last_date ? `${last_date.slice(0, 8)}01` : START_DATE
  let added = 0
  while (from <= today) {
    const toCandidate = addYears(from, WINDOW_YEARS)
    // biome-ignore lint/complexity/useMathMinMax: comparing ISO date strings, not numbers
    const to = toCandidate < today ? toCandidate : today
    const rows = await fetchWindow(def.code, from, to)
    transaction(() => {
      for (const row of rows) {
        const value = Number(row.valor)
        if (!Number.isFinite(value)) continue
        upsertObservation.runSync(db, { series_id: id, date: toIso(row.data), value })
        added++
      }
    })
    const next = new Date(`${to}T00:00:00Z`)
    next.setUTCDate(next.getUTCDate() + 1)
    from = next.toISOString().slice(0, 10)
  }
  markSynced.runSync(db, { id, synced_at: new Date().toISOString() })
  return { slug, added }
}

let inFlight: Promise<unknown> | null = null

/** Syncs every series. Concurrent callers share one run. */
export function syncAll(): Promise<unknown> {
  inFlight ??= (async () => {
    try {
      ensureCatalog()
      const results = []
      for (const def of CATALOG) results.push(await syncSeries(def.slug))
      return results
    } finally {
      inFlight = null
    }
  })()
  return inFlight
}

/**
 * Called by loaders. With no data yet it waits for the first download.
 * With stale data it refreshes in the background and answers with what is stored.
 */
export async function refreshIfStale(): Promise<void> {
  ensureCatalog()
  const rows = listSeries.runSync(db)
  const empty = rows.some((r) => r.n === 0)
  const stale = rows.some((r) => !r.synced_at || Date.now() - Date.parse(r.synced_at) > STALE_MS)
  if (empty) {
    await syncAll()
  } else if (stale) {
    syncAll().catch((error: unknown) => console.error('background sync failed', error))
  }
}
