import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { migrateLocalDatabase } from './migrate'
import { migrations } from './migrations.generated'
import { openTestDatabase } from './testing/test-database'
import type { LocalDatabase } from './types'

const SCHEMA_TABLES = [
  'accounts',
  'categories',
  'transactions',
  'debtors',
  'debt_operations',
  'planned_payments',
  'exchange_rates',
  'app_settings',
  'sync_outbox',
  'sync_conflicts',
  'sync_meta',
] as const

function tableNames(db: LocalDatabase): string[] {
  const rows = db
    .all<{ name: string }>(sql`SELECT name FROM sqlite_master WHERE type = 'table'`)
  return rows.map((row) => row.name)
}

function appliedMigrationCount(db: LocalDatabase): number {
  const rows = db.all<{ count: number }>(sql`SELECT count(*) AS count FROM __drizzle_migrations`)
  return rows[0]?.count ?? 0
}

describe('migrateLocalDatabase', () => {
  it('creates every schema table on a fresh database', async () => {
    const db = openTestDatabase()
    expect(tableNames(db)).not.toContain('accounts')

    await migrateLocalDatabase(db)

    const tables = tableNames(db)
    for (const table of SCHEMA_TABLES) {
      expect(tables).toContain(table)
    }
  })

  it('records one applied migration per journal entry and is idempotent', async () => {
    const db = openTestDatabase()

    await migrateLocalDatabase(db)
    await migrateLocalDatabase(db)

    expect(appliedMigrationCount(db)).toBe(migrations.journal.entries.length)
  })
})
