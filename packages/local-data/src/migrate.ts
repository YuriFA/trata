// Driver-agnostic migration of a local database against the inlined
// journal. drizzle's own SQLite migrators are tied to a runtime (the expo
// one imports `react`, the node one reads `.sql` files from disk), so the
// package performs the two steps every drizzle migrator performs - resolve
// the journal into migration entries, hand them to the dialect - against
// `migrations.generated`, which every runtime can import. Apps call this
// right after opening their driver; the test helper does the same.

import { migrations } from './migrations.generated'
import type { LocalDatabase } from './types'

type JournalEntry = (typeof migrations.journal.entries)[number]

/** One resolved journal entry in the shape `dialect.migrate` consumes. */
interface MigrationFile {
  sql: string[]
  bps: JournalEntry['breakpoints']
  folderMillis: number
  hash: string
}

function readMigrationFiles(): MigrationFile[] {
  const bundles = migrations.migrations as Record<string, string | undefined>
  return migrations.journal.entries.map((entry) => {
    const query = bundles[`m${String(entry.idx).padStart(4, '0')}`]
    if (!query) {
      throw new Error(`Missing migration: ${entry.tag}`)
    }
    return {
      sql: query.split('--> statement-breakpoint'),
      bps: entry.breakpoints,
      folderMillis: entry.when,
      hash: '',
    }
  })
}

/**
 * Applies every journal entry not yet recorded in `__drizzle_migrations`
 * (drizzle's own bookkeeping), so calling it again on a migrated database
 * is a no-op.
 */
export async function migrateLocalDatabase(db: LocalDatabase): Promise<void> {
  // `dialect` and `session` exist at runtime but are not part of the public
  // BaseSQLiteDatabase type; drizzle's migrators reach them the same way.
  const { dialect, session } = db as unknown as {
    dialect: { migrate: (files: MigrationFile[], session: unknown) => unknown }
    session: unknown
  }
  await dialect.migrate(readMigrationFiles(), session)
}
