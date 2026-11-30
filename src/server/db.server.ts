import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

function databasePath(): string {
  const url = process.env.DATABASE_URL ?? 'sqlite:./data/app.db'
  if (!url.startsWith('sqlite:')) {
    throw new Error(`DATABASE_URL must be a sqlite: URL, got ${url}`)
  }
  return resolve(url.slice('sqlite:'.length))
}

function open(): DatabaseSync {
  const path = databasePath()
  mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('pragma journal_mode = wal; pragma foreign_keys = on; pragma busy_timeout = 5000;')
  return db
}

// One connection per server process, kept across hot reloads in dev.
const globalForDb = globalThis as unknown as { db?: DatabaseSync }
export const db = globalForDb.db ?? (globalForDb.db = open())

export function transaction<T>(fn: () => T): T {
  db.exec('begin')
  try {
    const result = fn()
    db.exec('commit')
    return result
  } catch (error) {
    db.exec('rollback')
    throw error
  }
}
