# Proposal

## Why

On a device whose local database has never completed a pull (a fresh PWA
install, a cleared browser), the first login starts the initial sync in the
background while every data screen already reads from the empty local
database. Until that pull completes, the app renders exactly the same
"no accounts / no transactions" state as a genuinely empty account, so a
user who goes offline - or simply looks at the screen - before the pull
finishes sees what looks like data loss. Nothing in the UI distinguishes
"still downloading" from "empty", and nothing retries visibly.

An iOS report of missing offline data prompted the investigation but was not reproduced. This change addresses two confirmed gaps: the app does not distinguish an incomplete first download from an empty account, and a database open failure can leave startup waiting indefinitely.

## What Changes

- **Initial-download completion signal (shared engine).** The sync engine
  persists whether a pull phase has ever run to completion against this
  database and exposes the flag through its state and run outcome. Wiping
  or rebinding the database resets it; a household rebase keeps it (the
  device already holds data).
- **Web: initial download gate.** While the user is authenticated and the
  first pull has not completed, a blocking "Loading your data" screen
  replaces data screens. It reports progress as each page is saved, offers retry and sign-out on failure, and dismisses itself when the pull completes. Upgrades with an existing owned database containing local data keep it accessible while syncing in the background. Fresh and cleared databases are not exempt.
- **Web: explicit local-database open failure.** A database that fails to
  open (worker boot, SQLite-WASM, OPFS) becomes a distinct boot state with
  a clear message and a reload action, instead of a silent infinite hang
  that mimics a fresh device.
- **Mobile: no UI change.** The engine flag is shared code but is not
  consumed by the mobile app in this change.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `web-local-data`: adds the initial-download gate (authenticated + first
  pull incomplete = blocking loading state with retry and sign-out) and the
  explicit local-database open-failure boot state.
- `sync-protocol`: adds the initial-download completion signal - the engine
  persists and exposes whether a pull has ever completed on this database,
  with defined reset semantics (wipe/rebind reset it, household rebase
  keeps it).

## Impact

- `packages/local-data/src/sync/`: `sync-engine.ts` (pull phase reports
  caught-up, run persists the flag, state exposes it), `sync-meta.ts` (new
  key, wipe list), `sync-engine.test.ts`.
- `apps/web/src/shared/lib/local-db/`: `local-db-api.ts` (state field, boot
  error signal), `local-db.ts` (`db-error` boot state), `local-db-worker.ts`
  (report boot failure), `sync-composable.ts` (expose the flag).
- `apps/web/src/app/layout/`: `BootGate.vue` (db-error branch),
  `AppShell.vue` (gate placement), a new initial-download gate component.
- `packages/i18n`: new `ru`/`en` keys.
- Web unit tests: boot gate, initial-download gate, local-db boot error;
  engine tests for the flag and its reset semantics.
- No OpenAPI contract, backend, or mobile changes.
