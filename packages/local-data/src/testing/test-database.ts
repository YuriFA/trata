// Test-only database factory: builds a real SQLite database over Node's
// built-in SQLite (`node:sqlite`), so the package's unit tests run against
// a real SQLite engine under vitest (real transactions, real rollbacks).
//
// The adapter implements exactly the `SQLiteDatabase` surface the drizzle
// expo driver touches: `prepareSync(sql)` returning statements with
// `executeSync` / `executeForRawResultSync`. Importing the driver through
// its `driver` subpath keeps `expo-sqlite` (native) out of the test runtime;
// the subpath imports only drizzle-orm internals. (drizzle-orm 0.45.2 has no
// `node-sqlite` driver - this adapter is the proven path.) Migration goes
// through the package's own react-free `migrateLocalDatabase`.
//
// NEVER import this from app code - it exists for `*.test.ts` files only
// (through the `@trata/local-data/testing` entry).

import { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/expo-sqlite/driver'
import { migrateLocalDatabase } from '../migrate'
import type { LocalDatabase } from '../types'
import { migrations } from '../migrations.generated'
import * as schema from '../schema'

/** The expo-sqlite client subset consumed by drizzle's expo driver. */
function createNodeSqliteClient(raw: DatabaseSync) {
  const statements = new Map<
    string,
    { object: ReturnType<DatabaseSync['prepare']>; arrays: ReturnType<DatabaseSync['prepare']> }
  >()

  const prepare = (source: string) => {
    let pair = statements.get(source)
    if (!pair) {
      const object = raw.prepare(source)
      const arrays = raw.prepare(source)
      arrays.setReturnArrays(true)
      pair = { object, arrays }
      statements.set(source, pair)
    }
    return pair
  }

  const client = {
    prepareSync(source: string) {
      const { object, arrays } = prepare(source)
      return {
        executeSync(params: unknown[]) {
          const result = object.run(...(params as never[]))
          return {
            changes: Number(result.changes),
            lastInsertRowid: Number(result.lastInsertRowid ?? 0),
            getAllSync: () => object.all(...(params as never[])),
            getFirstSync: () => object.get(...(params as never[])) ?? null,
          }
        },
        executeForRawResultSync(params: unknown[]) {
          return { getAllSync: () => arrays.all(...(params as never[])) }
        },
      }
    },
  }
  return client
}

/**
 * Opens a database with NO migrations applied. Defaults to in-memory; pass a
 * file path for restart-persistence scenarios (engine reopen etc.).
 */
export function openTestDatabase(path = ':memory:'): LocalDatabase {
  const raw = new DatabaseSync(path)
  // The adapter implements the driver's runtime surface; the type satisfies
  // the package's generic LocalDatabase only through this cast.
  const client = createNodeSqliteClient(raw) as unknown as Parameters<typeof drizzle>[0]
  const db = drizzle(client, { schema })
  return db as unknown as LocalDatabase
}

/** Opens a database and applies the package schema (`openTestDatabase` + migrations). */
export async function createTestDatabase(path = ':memory:'): Promise<LocalDatabase> {
  const db = openTestDatabase(path)
  await migrateLocalDatabase(db)
  return db
}
