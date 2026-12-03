# Design

## Context

See proposal.md - Why. Relevant current state:

- Every web data screen reads from the local SQLite database through the
  worker-backed repositories (`apps/web/src/app/repositories.ts`); there is
  no server-backed read path for accounts, categories, or transactions.
- The sync engine (`packages/local-data/src/sync/sync-engine.ts`) runs
  push-then-pull; `pullPhase` loops pages until `nextCursor === null` and
  returns early (silently) on a transport error. `run()` stamps
  `last_synced_at` after every non-paused run, **including one whose pull
  failed mid-way** - so `lastSyncedAt` cannot mean "caught up".
- The run policy (`run-policy.ts`) skips a run silently when the household
  check rejects (offline / backend down) and only retries at the next
  session boundary; nothing reports the skip.
- The web boot (`local-db.ts`) resolves a `booting → ready | db-busy`
  state from two worker signals. If the worker fails before signalling
  (script not served, SQLite-WASM fetch fails, OPFS unavailable), the
  boot promise never settles: every repository call awaits it forever and
  the UI spins with no error.
- Boot placement: `App.vue → AppShell → BootGate → (sidebar + RouterView)`.
  `BootGate.vue` already owns boot-state rendering.

## Goals / Non-Goals

**Goals:**

- Make "first download in progress" and "first download failed" explicit,
  mutually exclusive, user-visible states that never look like an empty
  account.
- Make "local database failed to open" an explicit boot state.
- Derive the gate's condition from durable engine state, not from timing
  heuristics.

**Non-Goals:**

- Any change to how or when the engine runs (ordering, triggers, backoff).
- A "currently caught up" indicator for steady-state sync; the existing
  sync-status widget keeps that role.
- Mobile UI. The engine flag is shared; mobile does not consume it here.
- Changes to anonymous mode or to the ownership / household gates.

## Decisions

### D1 - Completion flag: a dedicated `sync_meta` key set only by a caught-up pull

Store the initial download state in `sync_meta` (`pending`, `legacy-available`, or `complete`; missing means not yet classified). Persist `complete` in the same transaction as the terminal page and cursor. Only an actual terminal page can set it, including an empty server stream. The engine exposes durable completion in state and run outcomes; `pullCaughtUp` separately reports whether this run reached the terminal page.

Alternatives rejected:

- _`pull_cursor > 0`_: a server with no changes completes at cursor 0
  (false negative); a pull interrupted after one page has cursor > 0
  (false positive).
- _`lastSyncedAt`_: written even when `pullPhase` bailed on a transport
  error, so it claims completion after a partial pull.
- _"Local DB has rows"_: a legitimate empty account never passes the gate.

### D2 - Reset on wipe, preserve on rebase

The web worker classifies an untracked database once at startup, before authentication can bind an owner or start a pull. An existing owner plus any live local user record yields `legacy-available`; otherwise write `pending`. This is a gate exemption, not evidence that a pull finished. Wipe and rebind reset the state to `pending` and clear any progress atomically, so a later restart cannot mistake partial downloads for legacy data. Household rebase preserves the gate state, but resets the progress counter along with the cursor.

### D3 - Gate placement and condition

New `apps/web/src/app/layout/InitialDownloadGate.vue`, mounted inside
`BootGate`'s ready slot around the whole shell content (sidebar +
`RouterView`), so navigation cannot reach an empty data screen either. Keep the ownership and household choice dialogs outside the new gate: the choices may be needed before sync can proceed. Show the gate when authenticated until the first pull succeeds, unless the worker reports the legacy exemption. Wait for the worker's first state snapshot before showing authenticated data screens.

Three visual sub-states driven by engine state:

```
authenticated && !initialPullComplete
│
├─ running, or no run finished yet       → downloading (spinner, "Загружено N записей")
├─ last run finished, not caught up      → failed (message, Retry, Sign out)
└─ skipped by the household gate         → failed (same surface)
```

Progress is a cumulative count of change entries processed, not a percentage or a count of live entities. Commit the count with each pending pull page and cursor, then publish the state so the UI advances while the next page is still pending. Cursor and progress survive retries and reloads together. A completed outcome distinguishes an error from a pull still in progress.

Retry calls `useSyncController().runNow(true)` (full cycle, bypasses
backoff; the policy re-runs the household check when it is not current).
Sign-out calls `auth.logout()` (existing behavior: keeps local data,
returns to anonymous mode) - which unmounts the gate by itself.

Why not reuse the sync-status widget: it is a passive badge on every
screen; the spec requires that the user never reaches an empty data
screen, which only a shell-level replacement guarantees.

### D4 - Reporting a skipped run so the gate can fail honestly

The run policy silently returns when the household check rejects, so on a
fresh device with the backend unreachable the gate would show "downloading"
forever with no run ever having happened. Add an optional
`onRunSkipped?(reason)` callback to `createSyncRunPolicy` options, invoked
when `gatedRun` returns before `engine.run`. It is additive and optional:
mobile passes nothing and is unaffected. The web controller maps it to the
gate's failed state. `navigator.onLine === false` also maps to failed so
airplane mode is reflected before the first run is even attempted.

### D5 - `db-error` boot state

- Worker: wrap `boot()` in try/catch; on failure post a structured message
  `{ type: LOCAL_DB_ERROR_SIGNAL, message }` via raw `postMessage` (the
  same id-less channel the existing signals use).
- Main thread: the boot signal listener accepts the error message; the
  boot promise rejects and `bootState` becomes `'db-error'`. A `Worker`
  `error` event (script failed to load - the offline-without-precache
  case) maps to the same state.
- `BootGate.vue` renders the new branch mirroring `db-busy`: title,
  description, reload. Because the app is not rendered in this state, no
  query runs; repository proxies reject instead of hanging, so any
  stray caller fails loudly.
- `loadOwnerFlag` and the auth store already `.catch` the boot promise;
  verify no other caller assumes it always resolves.

### D6 - i18n

New keys in `packages/i18n` (`ru`, `en`): `boot.dbErrorTitle`,
`boot.dbErrorDescription`, `initialDownload.title`,
`initialDownload.description`, `initialDownload.progress` (`{count}`),
`initialDownload.failedTitle`, `initialDownload.failedDescription`,
`initialDownload.sessionExpired`, and `initialDownload.retry`. Reuse `auth.signOut`. Copy in Russian is the source; English mirrors it.

## Risks / Trade-offs

- [Blocking gate on a very large first pull] → the counter shows progress;
  the pull is paginated and a fresh device has no local work competing.
  Sign-out is offered only on failure (per spec), so a genuinely slow
  download stays a wait - accepted for a one-time event.
- [Partial data visible after sign-out from a failed gate] → the user made
  an explicit choice after reading the failure message; the offline
  indicator still shows sign-in pending. Accepted.
- [Shared engine change touches mobile] → additive meta key and two
  read-only fields on state/outcome; no mobile behavior change. Mobile
  type-check and suite must stay green in tasks.
- [`navigator.onLine` is advisory] → it only flips the gate to failed
  early; Retry is harmless when the network is actually up.
- [Session expires during the first download] → a worker sync 401 pauses the engine. Explain that the session expired and use sign-out and sign-in as the recovery path, rather than retrying a paused engine. If the main-thread session is already cleared, the app continues in anonymous mode as before.

## Migration Plan

Client-only and additive: use the existing `sync_meta` key-value shape. The worker's one-time classification above preserves access after upgrade without claiming sync has completed. No feature flag or SQL schema migration. Rollback redeploys the previous web build, which ignores the new metadata.
