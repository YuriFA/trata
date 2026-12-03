# ADR-0009: The web PWA is the single client - the Expo mobile app is removed

- **Status:** Accepted (2026-12-02)
- **Scope:** repository (the `apps/mobile` workspace and its tooling),
  `packages/local-data` (consumer set, not its contract), specs and docs;
  no backend or API change
- **Related:** OpenSpec change `remove-mobile-app` (the removal itself);
  `openspec/specs/web-pwa` (installability, offline shell, prompted
  updates), `openspec/specs/web-push` and ADR-0007 (reminder delivery,
  the first decision that already treated the PWA as the only live
  client), `docs/architecture/invariants.md` #11 and #16 (repository seam
  and client local data boundary, unchanged), `docs/deployment.md`
  (the iOS PWA manual checklist this decision adds)

## Context

The repository carried two clients for one product: the Vue 3 web app and
a React Native (Expo) mobile app, twins over the same `@trata/api`,
`@trata/local-data`, `@trata/money`, `@trata/dates` and `@trata/tokens`
packages. Every domain feature was implemented twice, in two UI frameworks,
with two test stacks (Vitest + Playwright versus Jest + Maestro) and two
copies of the design palette and the category icon catalog kept in sync
by drift tests. By December 2026 the facts were:

- **Nobody used the mobile app.** It was never published: the bundle
  identifier was the Expo default, there was no store build configuration,
  and its only consumers were the author's development builds.
- **It was already frozen.** The last commit touching `apps/mobile` is
  dated 2026-09-16; the web app kept receiving features in the same period
  (category management, CSV import/export, theme, command palette), and
  the mobile UI had drifted behind the web design.
- **Everything of value already lived in the web.** The offline-first
  engine was extracted into `@trata/local-data` and the web app runs on
  it (SQLite-WASM over OPFS in a worker). The web app has a phone-layout
  shell (bottom tab bar, FAB, bottom-sheet drawers below 768px) since the
  `web-mobile-bottom-nav` and `web-mobile-drawers` changes. Plan reminders
  reach the web through Web Push (ADR-0007).
- **No native capability was in use.** The app's native module surface was
  SQLite, local notifications, advisory background fetch (development
  builds only), crypto for ids, a blur effect and the manifest constant.
  No biometrics, secure storage, camera, haptics or store presence.

Maintaining two design systems for a personal project was not sustainable,
and the "twin app" framing in the docs kept describing a client that no
longer moved.

## Decision

1. **Remove `apps/mobile` entirely.** The code, tests, Maestro flows, its
   `AGENTS.md` and conventions docs go, together with the tooling that
   existed only for it: the mobile dependency-cruiser config, the mobile
   segments of `pnpm arch:check` / `pnpm lint:design`, the `format-mobile`
   pre-commit hook, the knip workspace entry, the mobile render target of
   the sync-catalog generator, the `./mobile` export of `@trata/tokens`,
   and the four React-family vendored agent skills. Nothing is kept in a
   "frozen" or "deprecated" state: a dead twin in the tree misleads every
   reader and every agent.
2. **The web PWA is the product's single client.** Desktop and phone are
   the same codebase at two viewport layouts (`openspec/specs/web-screens`,
   responsive-interface principle). The web-screens requirement that
   treated the mobile app as the reference for parity is replaced by
   parity between the web app's own layouts.
3. **`@trata/local-data` stays a package.** It is a clean, tested,
   platform-agnostic seam (schema, outbox, sync engine, repositories,
   migrations); folding it into the app would mix worker-side engine code
   into the app's FSD tree for no gain. Its mobile-only seams go (the
   expo-crypto id factory rationale, the mobile conflict-label catalog
   artifact); the react-free `migrateLocalDatabase` migrator, previously a
   private copy in the web app, moves into the package so the package's
   tests no longer depend on `react` being resolvable.
4. **Canonical artifacts get one home.** The category icon catalog lives
   in the web app (`entities/category/config/category-appearance.ts`); the
   palette lives in `packages/tokens/src/index.css`. The two-copy
   contracts and their drift tests disappear.
5. **Specs are re-homed by topic, not by origin.** The six local-data
   requirements the web depends on that were specified only in the
   `mobile-local-data` capability move to `sync-protocol` (outbox and
   per-record revision rules), `web-local-data` (local domain-rule
   enforcement) and `planned-payments` (monthly normalization). The three
   mobile-only capabilities are retired.

## Consequences

- **Accepted losses** (the mobile app's capabilities with no web
  equivalent): plan reminders without signing in (the web delivers
  reminders through Web Push, which requires an authenticated session and
  an installed PWA on iOS 16.4+); advisory background synchronization (the
  web syncs while the app is open); native storage guarantees (see below);
  store presence (never used).
- **iOS needs device verification.** Web Push works for
  [Home Screen web apps](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/),
  and the app does not sync in the background. Safari 17 and later support
  [`navigator.storage.persist()`](https://webkit.org/blog/14403/updates-to-storage-policy/),
  but WebKit decides whether to grant the app's request. Best-effort
  storage can be evicted. Signed-in users can recover synced records from
  the server; anonymous users have no server copy. The SQLite-WASM spike
  never ran on Safari and Playwright's
  WebKit has no OPFS, so the Safari path has no automated coverage: the
  deploy-time smoke checklist gains a manual iOS PWA pass (install,
  airplane-mode cold start, persistence across kill/reopen and reload,
  connectivity return and sync, update prompt, one reminder push), and it
  is the first thing to re-run when an iOS storage or offline issue is
  reported.
- **Android** is covered by the same PWA with first-class install and push
  in Chrome; it has not been exercised on a device yet.
- **A native wrapper is not decided here.** If store presence or a native
  capability becomes necessary, wrapping the web app (Capacitor or a
  similar shell over the same code) is a new decision with its own ADR;
  a second UI codebase is not on the table.
- **Tooling shrinks**: `arch:check` and `lint:design` cover packages and
  web only; web FSD stays enforced in CI by steiger. The lockfile loses
  the `react` / `react-native` / `expo` tree, which had also been kept
  alive as drizzle-orm's resolved optional peer.
- **Historical records stay as written**: `docs/architecture/audit-2026-09.md`,
  `docs/architecture/findings.md`, the "Observed vs documented intent"
  table in `docs/architecture/overview.md` and the archived OpenSpec
  changes still mention the mobile app as the dated records they are.
