# Design

## Context

See proposal.md for motivation. The current state that shapes the
approach:

- The web app depends on the mobile app as a *canonical source* in two
  places: the category icon/color catalog (`apps/mobile/src/entities/
  category/config/category-appearance.ts`, mirrored by the web with a drift
  test that imports it, kept resolvable inside the web Docker image by a
  `node_modules` symlink) and the design palette (`packages/tokens/src/
  mobile.css`, canonical, with `index.css` as the web copy).
- `@trata/local-data` is consumed by both apps. Its test helper imports
  `drizzle-orm/expo-sqlite/migrator`, which imports `react` at module level;
  `react` is resolvable only because `apps/mobile` depends on it (the
  workspace uses a hoisted install). The web keeps its own react-free
  migrator (`apps/web/src/shared/lib/local-db/sqlite-wasm-database.ts`).
- The sync-catalog generator (`tools/sync-catalog`) emits a mobile-only
  artifact and the drift gate `sync-catalog:gen-check` diffs it.
- Six local-data-layer requirements the web depends on are specified only in
  `openspec/specs/mobile-local-data`; the specs delta of this change
  re-homes them (see specs/).
- Tooling touches mobile in: `.dependency-cruiser.mobile.cjs`, root
  `arch:check` / `lint:design` scripts, `lefthook.yml` (`format-mobile`),
  `knip.json`, CI comments, and the `apps/web/Dockerfile` / `.dockerignore`.

## Goals / Non-Goals

**Goals:**

- The web app's gates are green after every step of the change: type-check,
  lint, i18n lint, format, unit tests, e2e including the PWA suite, steiger,
  `pnpm knip`, `pnpm arch:check`, `pnpm lint:design`, `sync-catalog:gen-check`,
  and the Docker image build.
- No behavior change for web users; no web code path changes apart from
  the migration seam and the removal of the two drift guards.
- After the change every canonical artifact has exactly one home, and
  nothing in the repo imports, links to, or symlinks into `apps/mobile`.
- Every local-data-layer behavior the web relies on stays specified.
- The decision, its rationale, and its accepted losses are recorded in an
  ADR, not only in `AGENTS.md`.

**Non-Goals:**

- Folding `@trata/local-data` into the web app.
- New web features (income overview screen, reminders without sign-in).
- A native wrapper (Capacitor or similar) or store presence.
- Renaming `web-local-data` or any other capability.
- Editing dated records (`docs/architecture/audit-2026-09.md`,
  `docs/architecture/findings.md`, the "Observed vs documented intent"
  table in `overview.md`, archived changes) and tool state files
  (`.superdesign/resume.json`).
- The unrelated technical-debt items (seed hand-sync, `workbox-window`).

## Decisions

### D1. Order of operations: re-home first, delete second, in one change

Steps, each leaving the web green:

1. Package seam: move the web's react-free `migrateLocalDatabase(db)`
   into `packages/local-data/src` and export it; switch the package's test
   helper to it (dropping the `react`-importing drizzle migrator); make
   the web `sqlite-wasm-database.ts` import it and delete its private copy.
2. Canonical re-homing while mobile still exists: web
   `category-appearance.ts` header becomes canonical; delete
   `apps/web/src/entities/category/config/category-icons-sync.test.ts`;
   drop the `apps/web/Dockerfile` symlink step and the `.dockerignore`
   re-includes for the mobile file.
3. Delete `apps/mobile/` and its tooling: `.dependency-cruiser.mobile.cjs`,
   the mobile segments of `arch:check` / `lint:design`, `format-mobile` in
   lefthook, the `apps/mobile` knip entry and its ignore, CI comments,
   the mobile render target and `mobileConflictLabelRu` field in
   `tools/sync-catalog` (regenerate the three remaining artifacts so
   `sync-catalog:gen-check` passes), the `./mobile` export and
   `mobile.css` in `packages/tokens`, `configureIdFactory`'s mobile
   rationale, and mobile-referencing comments in `local-data`. Then
   `pnpm install` to regenerate the lockfile without `react` and the
   Expo/RN dependency tree.
4. Specs: the deltas in this change; direct Purpose edits in the main
   `analytics` and `sync-protocol` specs (not requirement changes, so not
   deltas, following the precedent of `migrate-mobile-forms-to-rhf-zod`).
5. Docs and `docs/adr/0009-web-pwa-single-client.md`.
6. Skills: remove the four React-family vendored skills, update
   `skills-lock.json`, recreate `.zcode/skills`.
7. Verification: every gate listed under Goals, plus the iOS PWA manual
   checklist (D7).

Rationale: steps 1-2 remove every edge from web to mobile *before* the
deletion, so step 3 is a pure subtraction with no web edits and no red
window. Alternative: delete first and repair the web afterwards; rejected
because it leaves the package tests broken (`react` gone) and a larger,
harder-to-review repair diff.

### D2. The category icon catalog stays in the web app

`apps/web/src/entities/category/config/category-appearance.ts` becomes the
canonical catalog; the drift test goes away.

Alternatives: moving the file into `packages/tokens` (rejected: the
package is CSS-only and the colors here are *data* stored on category
records through the API `color` field, not UI tokens) or into a new
package (rejected: a package with one consumer is a layer without a
second consumer). The seed hand-sync technical-debt item
(`domain/seeds.go` versus `DEFAULT_CATEGORIES`) is unchanged by this
decision.

### D3. `packages/tokens` keeps the web copy only

`src/index.css` is the only palette file; the `./mobile` export and
`mobile.css` are removed. Values are identical today (the mobile
`design-tokens-sync` test guaranteed it), so nothing migrates. The README
and both headers stop describing a two-copy contract; while there, the
README's stale palette description ("Pastel Playful Fintech", indigo
primary) is corrected to what the files and `.superdesign/design-system.md`
already say (Warm Paper Minimal, teal brand primary). `apps/web/src/style.css`
and `design-tokens-raw-hex.test.ts` lose their "diff-able against
`apps/mobile/global.css`" wording.

### D4. `@trata/local-data` stays a package; its mobile-only seams go

The package is a clean platform-agnostic boundary (5.3k source lines, 5k
test lines running on `node:sqlite`); folding it into the web app would
mix worker-side engine code into the app's FSD tree for no gain.

Removed seams: the `mobileConflictLabelRu` catalog field and the mobile
generated artifact (D1 step 3); the comment rationale of
`configureIdFactory` (the function stays as the deterministic test seam
its unit test uses); comments in `schema.ts`, `index.ts`, `types.ts`,
`sync/run-policy.ts`, `sync/ownership.ts`, `testing/test-database.ts`, and
`scripts/inline-migrations.mjs` that describe the mobile app as the
consumer. Kept: the `drizzle-orm/expo-sqlite/driver` import in the test
helper (it imports only drizzle-orm internals, no `expo-*` module; there is
no `node-sqlite` driver in drizzle-orm 0.45).

Added seam: `migrateLocalDatabase(db)` (D1 step 1), the driver-agnostic
migrator the SQLite-WASM spike already named as the package seam.

### D5. Spec re-homing by topic, not by origin

The six orphaned requirements move where their topic lives: outbox and
per-record revision rules to `sync-protocol` (the client half of the
protocol, which already speaks CLEAN/DIRTY and base revision), local
domain-rule enforcement to `web-local-data` (which already states local
validation for archives and account-less records), monthly normalization
to `planned-payments` (a rule of a plan set, not of a screen). The three
mobile capabilities are REMOVED with per-requirement migration pointers.
`web-local-data` is not renamed: the name is accurate now that the web app
is the only client, and renaming a capability is churn without behavioral
value. After archive, the emptied `openspec/specs/mobile-*/` directories
are removed if the archive leaves them behind.

### D6. Tooling removal is a pure subtraction; FSD enforcement stays in CI

Web FSD rules are enforced by steiger (`lint:fsd`, run in the `arch-check`
CI job); the mobile dependency-cruiser config was never the web's guard.
The `arch:check` script keeps the packages config and the web config.
`lint:design` keeps the web part. CI job names and the `design-lint` /
`arch-check` steps are unchanged; only their comment text changes.

### D7. iOS PWA gets a recorded manual checklist, executed once here

The web PWA becomes the only phone client, the SQLite-WASM spike never ran
on Safari, and Playwright's WebKit lacks OPFS, so the Safari path has no
automated coverage. `docs/deployment.md` replaces the "Mobile client"
smoke item with an "iOS PWA" checklist (Safari install to the Home Screen,
cold start in airplane mode, data present after kill and reopen, offline
reload, connectivity return and sync, update prompt after a redeploy, one
reminder push when signed in). `apps/web/AGENTS.md` points its "real
Safari >= 17 needs a manual verification pass" line at that checklist. The
checklist is executed once as the last task of this change.

### D8. ADR-0009 records the decision and its accepted losses

Context (two clients, zero mobile users, unpublished, frozen since
2026-09-16, design drift, shared engine already in the web), decision
(remove `apps/mobile`; the web PWA is the single client; `local-data`
stays a package), consequences (lost: on-device reminders without
sign-in, advisory background sync, native storage guarantees, store
presence; iOS PWA caveats per D7), and an explicit statement that a native
wrapper around the web app is a future decision, not pre-decided here.

## Risks / Trade-offs

- [`react` disappears from the hoisted install and the `local-data` tests
  break on the drizzle migrator import] → D1 step 1 lands before the
  deletion; the package test suite is part of every step's gate run.
- [`pnpm knip` reports exports in `local-data` that only the mobile app
  consumed] → run knip right after step 3; remove dead exports, or keep
  them with a one-line justification if they are part of the package's
  intended public API.
- [The web Docker image build breaks after the Dockerfile change] → the
  image build is a CI job and part of the verification step.
- [`sync-catalog:gen-check` fails on the removed mobile artifact] → the
  generator, its manifest, and the generated artifacts change in the same
  commit as the deletion.
- [The archive step leaves empty `mobile-*` spec directories] → verified
  and removed in the archive task.
- [The iPhone PWA path is unverified] → D7; the checklist is the first
  thing to re-run when an iOS storage or offline issue is reported.
- [Loss of native storage guarantees on iOS: Safari offers no
  `navigator.storage.persist()`, so an installed PWA's data is evicted
  under storage pressure and cannot be protected] → accepted in ADR-0009;
  signed-in users have the server copy, anonymous users do not. Mitigation
  beyond the checklist (for example a storage-health indicator) is a
  separate change.
- [Mobile dev builds installed on a device keep working with stale local
  data] → no users; nothing to migrate; the app is removed from the device
  by its owner.

## Migration Plan

Single pull request, no backend change, no deploy ordering: the next web
image build picks up the Dockerfile change. Rollback is a revert of the
pull request. The archived specs' deltas are synced into the main specs at
archive time.
