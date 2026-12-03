# Proposal

## Why

The repo carries two client applications for one product: the Vue 3 web
app and the React Native (Expo) mobile app. The mobile app has no users
(it was never published: the bundle identifier is the Expo default, there
is no store build configuration) and has not received a commit since
2026-09-16, while the web app kept evolving. Maintaining two UI
frameworks, two design-system copies, and two test stacks (Jest + Maestro
versus Vitest + Playwright) for every domain feature is not sustainable
for a personal project, and the mobile UI has already drifted behind the
web. Everything of value in the mobile app already lives in the web: the
offline-first engine (`@trata/local-data`) is shared, the phone-layout
shell and bottom-sheet drawers exist in the web app, Web Push reminders
are implemented, and the mobile app uses no native capability (biometrics,
camera, secure storage, haptics) that the web lacks. The web PWA becomes
the single client; the decision and its consequences are recorded as
ADR-0009.

## What Changes

- **BREAKING**: remove `apps/mobile/` entirely (source, tests, Maestro
  flows, `AGENTS.md`, `docs/conventions/*`, plugins, assets) and its
  workspace/tooling surface: `.dependency-cruiser.mobile.cjs`, the mobile
  segments of `pnpm arch:check` / `pnpm lint:design`, the `format-mobile`
  lefthook hook, the `apps/mobile` knip workspace entry, the mobile
  render target of `tools/sync-catalog`, and the four React-family
  vendored skills (`react-native-best-practices`, `uniwind`,
  `vercel-react-best-practices`, `vercel-react-native-skills`) with their
  `skills-lock.json` entries.
- Make the web copies canonical and drop the two-copy contracts: the web
  `category-appearance.ts` is the only icon/color catalog (its drift test
  and the `apps/web/Dockerfile` / `.dockerignore` symlink workaround go
  away); `packages/tokens` keeps only `src/index.css` (the `./mobile`
  export and `mobile.css` are removed, the README and headers describe a
  single copy).
- Keep `@trata/local-data` as a package; remove its mobile-only seams
  (the `configureIdFactory` expo-crypto hook, the
  `mobileConflictLabelRu` catalog field and generated artifact) and
  mobile-referencing comments.
- Re-home the six local-data-layer requirements that are currently
  specified only in the mobile-local-data capability and that the web
  app depends on through `@trata/local-data` (local domain-rule
  enforcement, per-record version/sync state, atomic record + outbox
  writes, per-operation confirmation, operation coalescing, monthly
  normalization of plans).
- Retire the three mobile-only capabilities (`mobile-forms`,
  `mobile-transaction-edit`, `mobile-local-data`), drop the mobile
  requirement from `app-version`, and replace the web-screens "mobile
  parity" principle (the mobile app as reference) with a single
  responsive-interface principle.
- Update living documentation (root and web `AGENTS.md`,
  `docs/architecture/overview.md`, `docs/architecture/invariants.md`
  evidence lines, `docs/technical-debt.md`, `docs/assumptions.md`,
  `README.md`, `docs/deployment.md`, `openspec/config.yaml`,
  `.superdesign/design-system.md`) to describe one client. Historical
  records (`docs/architecture/audit-2026-09.md`,
  `docs/architecture/findings.md`, archived changes) are left untouched.
- Add `docs/adr/0009-web-pwa-single-client.md` and an iOS PWA manual
  verification checklist to `docs/deployment.md` (replacing the
  "Mobile client" smoke item), executed once as part of this change.

Non-goals: new web features (an income overview screen, reminders without
sign-in), a native wrapper around the web app (Capacitor or similar),
store presence, and folding `@trata/local-data` into the web app.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mobile-forms`: all requirements removed (the capability is retired with
  the mobile app).
- `mobile-transaction-edit`: all requirements removed (the capability is
  retired with the mobile app).
- `mobile-local-data`: all requirements removed. Screen-level requirements
  (home, income, debts, plans screens, on-device reminders) are retired
  with the app; archive, account-less, and sync-status requirements are
  already covered by `web-local-data` and `web-push`; the six local
  data-layer requirements move to `sync-protocol`, `web-local-data`, and
  `planned-payments` as listed below.
- `sync-protocol`: adds the client-side outbox requirements previously
  stated only for the mobile app: per-record version and sync state,
  atomic pending operation per mutation, individual confirmation
  removal, and coalescing of unsent operations.
- `web-local-data`: adds the local enforcement of backend domain rules
  (deletion guards, category type matching, distinct transfer accounts,
  tombstoned-record rejection) as a requirement of the web app's local
  mirror.
- `planned-payments`: adds the normalized monthly total of a plan set
  (monthly as-is, yearly / 12, weekly x 52/12, daily x 365/12, rounded
  half-up per plan) and rewords the sync-participation scenario that named
  the mobile app as the offline device.
- `app-version`: removes the mobile build-version requirement.
- `debts`: the sync-participation scenario no longer names the mobile app as
  the offline device (wording only).
- `web-screens`: replaces "Mobile parity principle" (mobile app as the
  reference for the shared feature set) with a single responsive
  interface principle (one codebase, two layouts by viewport, web-native
  navigation).

## Impact

- Code: `apps/mobile/` deleted; `apps/web/src/entities/category/config/`
  (canonical icon catalog, test removal), `apps/web/Dockerfile`,
  `.dockerignore`, `packages/tokens/*`, `packages/local-data/src/
  {id-factory.ts,schema.ts,index.ts,types.ts,sync/run-policy.ts,
  sync/ownership.ts,testing/test-database.ts}` comments and the
  expo-crypto seam, `tools/sync-catalog/{manifest.json,generate.mjs}`.
- Tooling/CI: root `package.json` scripts (`arch:check`, `lint:design`),
  `lefthook.yml`, `knip.json`, `.github/workflows/ci.yml` comments,
  `pnpm-lock.yaml`, `.agents/skills/`, `skills-lock.json`,
  `.zcode/skills/` symlinks.
- Docs/specs: the files listed under What Changes; `openspec/config.yaml`
  project context (one client, mobile status line, repo layout).
- API/backend: none. The OpenAPI contract, sync endpoints, and Web Push
  subscription endpoints are unchanged; the mobile app was a consumer
  of the same contract the web uses.
- Users: none exist for the mobile app. Web PWA users lose nothing; the
  capability the mobile app had that the web does not (reminders without
  signing in, advisory background sync, native storage guarantees) is
  recorded in ADR-0009 and accepted.
