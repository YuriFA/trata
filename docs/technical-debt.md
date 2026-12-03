# Technical Debt & Gotchas

Known, accepted-but-unresolved debts (audited 2026-08-20; additions from the
2026-09-01 full-repo audit — `docs/architecture/audit-2026-09.md`,
findings A16–A20/B7 — are tagged). Not a backlog —
concrete work items belong in an issue tracker or an OpenSpec change;
future work that is merely undecided lives in `docs/assumptions.md`. Fixed
or stale entries are removed, not archived.

## Workspace / CI

- **JS/TS CI is minimal.** JS jobs cover the contract drift gate
  (`ts-gen-check`), architecture (`arch-check` + web FSD lint), and design
  lint; everything else is local-only: no type-check, no web tests, no
  knip. (2026-09-01 audit, A18; also no `openspec validate` step anywhere.)
- **Web coverage thresholds are disabled** (acknowledged debt; ~500 unit
  tests exist but the bar is not enforced).

## Packages

- **Transport-level sync push failures are invisible per-op.** When
  `POST /api/sync/push` fails at the HTTP level (offline gate, network,
  request-level `VALIDATION_FAILED` during contract skew), the
  `@trata/local-data` engine leaves every queued op with `attempts`
  climbing, `sent_at` set, and `last_error` NULL - per-op `last_error` is
  only written from per-item results, so whole-batch failures have no
  outbox-visible diagnostic. Retry semantics are correct (backoff +
  idempotent opId replay); only observability is missing (found
  2026-08-25: 23 ops retried ~16x over 19 h with no recorded reason). The
  web sync status surfaces persisted per-op errors (web-local-data), so the
  gap is confined to transport-level failures. (Moved here from the former
  Mobile section when the mobile app was removed, ADR-0009.)
- **Seed categories are hand-synced** across Go `domain/seeds.go`, TS
  `DEFAULT_CATEGORIES`, `SEED_KEY_BY_SLUG`, and the locale JSON keys;
  `slug` exists only on the TS side (the backend never returns it).
- `packages/tokens` has no tsconfig/type-check; `api`/`money`/`i18n` have
  no READMEs.

## Web

- **`workbox-window` is an undeclared runtime dependency of web** (deploy-vps review): vite-plugin-pwa's virtual module imports it, but it resolves only through the repo's hoisted install (`.npmrc` `node-linker=hoisted`) — a clean isolated install fails. The web Dockerfile copies `.npmrc` as the workaround; the proper fix is declaring `workbox-window` in `apps/web/package.json` (version matching vite-plugin-pwa's workbox) and then dropping the .npmrc coupling.
- **Overlay primitives reach into reka-ui internals** (web-mobile-drawers):
  `shared/ui/drawer/DrawerContent.vue` neutralizes the nested picker's
  `aria-hidden` via a MutationObserver on reka's content root, and the
  responsive select components read `injectSelectRootContext` internals
  (`optionsSet`, `onTriggerChange`, `onOptionAdd`, `contentId`). Both are
  brittle against reka-ui upgrades (pinned 2.10.x); the tripwires are the
  overlay-presentation e2e (stack accessibility) and the select unit tests.
- `pages/accounts` edit-account feature has no public API barrel (FSD
  violation).
- No catch-all 404 route.
- Sentry integration is a TODO in `log-error.ts`.

- **`completeAuthentication` hand-rolls the adopt-if-unowned RPC pair**
  (unify-sync-run-policy Non-Goal): `entities/session/model/use-auth-store.ts`
  calls `db.meta.getOwnerUserId()` + `setOwnerUserId()` because the worker
  bridge exposes no `adoptUnowned` method, while the package already owns
  that invariant. Follow-up: expose `meta.adoptUnowned` on the bridge and
  delegate.

## Backend

- **`debtors.note` / `debt_operations.note` are dead columns awaiting their
  contract-phase drop** (simplify-debt-domain): no code has read or written
  them since `3e35f43`, but the drop migration (`000013_drop_debt_notes`,
  content in that commit) failed `scripts/check-migrations.sh` - rollback to
  the then-deployed `v2026.09.15` still inserts `note`, so dropping would
  break it (expand-contract, `docs/deployment.md` "Rollback"). The unshipped
  pair was removed; production stays at schema version 12. Next deploy after
  the expand deploy is tagged: restore the pair as `000013` (number never
  consumed in production) and add it to `grandfathered` in
  `scripts/check-migrations.sh` with that justification. Local dev DBs that
  already applied the old 13 need nothing.

## Stale configuration

- `backend/.sqlfluff` — `dialect = sqlite` (the project is Postgres).
- `apps/web/.i18nrc.json` — points at a nonexistent path (bundles live in
  `packages/i18n/src/locales/`).
