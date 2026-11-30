import { db } from './db.server'
import health from './health.sql'

/** Opens the database and reads a migrated table. Throws if either fails. */
export async function checkHealth() {
  const started = performance.now()
  const { datasets } = await health.run(db)
  return { datasets, dbMs: Math.round((performance.now() - started) * 100) / 100 }
}
