# Tasks

## 1. Package seam: react-free migrator

- [x] 1.1 Add an exported `migrateLocalDatabase(db)` to `packages/local-data/src` (built on the inline `migrations.generated` bundle and `db.dialect.migrate`, no `react` import), modelled on the web's private copy; verify with a new package unit test that migrates a fresh test database and asserts the schema tables exist, and that `pnpm -C packages/local-data type-check` and `test` pass.
- [x] 1.2 Switch `packages/local-data/src/testing/test-database.ts` to `migrateLocalDatabase` and drop the `drizzle-orm/expo-sqlite/migrator` import; verify `pnpm -C packages/local-data test` passes and `grep -rn "expo-sqlite/migrator" packages apps/web/src` returns nothing.
- [x] 1.3 Make `apps/web/src/shared/lib/local-db/sqlite-wasm-database.ts` import `migrateLocalDatabase` from `@trata/local-data` and delete its private copy; verify web `type-check`, `test:unit`, and the reload-persistence e2e spec (`pnpm --filter web test:e2e --project=firefox`) pass.

## 2. Canonical re-homing (the web becomes canonical)

- [x] 2.1 Rewrite the header of `apps/web/src/entities/category/config/category-appearance.ts` as the canonical catalog and delete `category-icons-sync.test.ts`; verify web `test:unit` passes and `grep -rn "apps/mobile" apps/web/src` returns nothing.
- [x] 2.2 Remove the `apps/mobile/package.json` COPY line, the `node_modules` symlink `RUN`, and the explaining comment from `apps/web/Dockerfile`, and the `apps/mobile` re-includes and their comments from `.dockerignore`; verify `docker build -f apps/web/Dockerfile .` succeeds (its type-check step is what needed the symlink).
- [x] 2.3 In `packages/tokens`: delete `src/mobile.css` and the `./mobile` export, rewrite the `src/index.css` header and `README.md` for a single copy (and correct the README's stale palette description to the files' actual direction); update the `apps/web/src/style.css` header and the `design-tokens-raw-hex.test.ts` comment that reference the mobile copy; verify web `lint:design` and `test:unit` pass and `grep -rn "tokens/mobile\|mobile.css" apps packages --include='*.css' --include='*.ts' --include='*.vue' --include='*.md' --include='*.json'` returns nothing.

## 3. Delete the mobile app and its tooling

- [x] 3.1 `git rm -r apps/mobile`; delete `.dependency-cruiser.mobile.cjs`; trim the mobile segments from `arch:check` and `lint:design` in the root `package.json`; drop the `apps/mobile` entry and the config ignore from `knip.json`; drop `format-mobile` from `lefthook.yml`; update the `arch-check` and `design-lint` comments in `.github/workflows/ci.yml`; run `pnpm install` and verify `grep -c "expo" pnpm-lock.yaml` prints `0` and `pnpm arch:check`, `pnpm lint:design`, and `pnpm knip` pass.
- [x] 3.2 In `tools/sync-catalog`: remove the mobile render target from `generate.mjs`, the `mobileConflictLabelRu` field from `manifest.json`, the mobile path from the `sync-catalog:gen-check` script, and the README mention; regenerate; verify `pnpm sync-catalog:gen-check`, `pnpm sync-catalog:parity`, and web `test:unit` (conflict-center labels) pass.
- [x] 3.3 In `packages/local-data`: reword `configureIdFactory`'s rationale to the test seam it is, and the mobile-referencing comments in `schema.ts`, `index.ts`, `types.ts`, `sync/run-policy.ts`, `sync/ownership.ts`, `testing/test-database.ts`, `scripts/inline-migrations.mjs` (also its "from apps/mobile" usage line and stale schema path), and `README.md`; remove any export knip reports as consumed only by the mobile app; verify `pnpm -C packages/local-data type-check test`, `pnpm knip`, and `grep -rniE "mobile|expo|hermes" packages/local-data --include='*.ts' --include='*.mjs' --include='*.md'` leaving only the `drizzle-orm/expo-sqlite/driver` import and its explanation.
- [x] 3.4 Update `apps/web/AGENTS.md` (drop the "mobile status machine" wording and the Maestro/mobile references; point the "real Safari >= 17 needs a manual verification pass" line at the deployment checklist from task 5.5) and the root `AGENTS.md` (repo layout, the shared-packages consumption line, the lefthook and `arch:check`/`lint:design` tooling paragraph, the documentation map entries for `apps/mobile/docs/conventions/*`); verify `grep -ni "mobile" AGENTS.md apps/web/AGENTS.md` only matches "mobile shell / mobile layout" wording.

## 4. Specs

- [x] 4.1 Edit the main specs' Purpose directly (not deltas): `openspec/specs/analytics/spec.md` ("on mobile" → the web app), `openspec/specs/sync-protocol/spec.md` ("the mobile app's local database" → "a client's local database"); verify `openspec validate remove-mobile-app --type change --strict` and `openspec validate --specs` pass.
- [x] 4.2 Update `openspec/config.yaml` project context: one client, drop `apps/mobile/` from the repository list, drop the "Mobile is in active development" status sentence and the "two clients" sentence, drop "mobile" from the money-invariant wording and from the AGENTS.md file list; verify `openspec status --change remove-mobile-app --json` still resolves.

## 5. Documentation and ADR

- [x] 5.1 Write `docs/adr/0009-web-pwa-single-client.md` (context, decision, consequences including the accepted losses and the iOS caveats, and the explicit statement that a native wrapper is a future decision) in the existing ADR format; verify the root `AGENTS.md` documentation map lists ADR-0009 and `docs/architecture/overview.md` links it.
- [x] 5.2 `docs/architecture/overview.md`: remove the Mobile section, the "Mobile write path" cross-cutting flow, and the mobile column/row of the testing-boundaries table; update the shared-packages consumption wording and the web test counts to the current numbers; verify `grep -n "Mobile\|apps/mobile" docs/architecture/overview.md` matches only the dated "Observed vs documented intent" table.
- [x] 5.3 `docs/architecture/invariants.md`: keep every rule; rewrite the evidence lines that cite mobile (#2, #3, #6, #9, #11, #14, #15, #16) to web-only evidence and correct #15's enforcement status (web steiger runs in CI); verify `grep -ni "mobile" docs/architecture/invariants.md` returns nothing.
- [x] 5.4 `docs/technical-debt.md`: remove the Mobile section and the mobile-tests mention under "JS/TS CI is minimal"; `docs/assumptions.md`: prune the "Mobile i18n wiring" decided direction; verify `grep -ni "mobile" docs/technical-debt.md docs/assumptions.md` returns nothing.
- [x] 5.5 `README.md`: drop the `apps/mobile/` layout line and the "Mobile" run section, update the test table and suite sizes, keep the PWA mobile screenshot; `docs/deployment.md`: replace the "Mobile client" smoke item with the iOS PWA manual checklist (Safari install to the Home Screen, cold start in airplane mode, data present after kill and reopen, offline reload, connectivity return and sync, update prompt after a redeploy, one reminder push when signed in); `.superdesign/design-system.md`: reword the three "mobile copy canonical / two clients" sentences; verify `grep -rn "apps/mobile\|React Native\|Expo" README.md docs/deployment.md .superdesign/design-system.md` returns nothing.

## 6. Skills

- [x] 6.1 Remove `.agents/skills/{react-native-best-practices,uniwind,vercel-react-best-practices,vercel-react-native-skills}`, delete their entries from `skills-lock.json`, and recreate `.zcode/skills` with the symlink loop documented in the root `AGENTS.md`; verify `ls -l .zcode/skills` lists only `superdesign` as a valid symlink and `skills-lock.json` has the matching single entry.

## 7. Verification

- [x] 7.1 Clean-install gate run: `pnpm install --frozen-lockfile`, then `pnpm -C apps/web type-check lint i18n:lint format test:unit`, `pnpm --filter web lint:fsd`, `pnpm knip`, `pnpm arch:check`, `pnpm lint:design`, `pnpm sync-catalog:gen-check`, `pnpm -C packages/local-data type-check test`, `pnpm -C packages/api test`, and in `backend/` `go test ./...` and `make gen-check` as the unchanged contract baseline; verify all green.
- [x] 7.2 Web e2e: the full `E2E_HEADLESS=1 pnpm --filter web test:e2e` (both projects) and `pnpm --filter web test:e2e:pwa`; verify both suites pass (offline reload, multi-tab lock, PWA shell, update prompt).
- [x] 7.3 Build the production web image from the repo root with `apps/web/Dockerfile`; verify the build succeeds and the running image serves the shell, `sw.js` (`no-cache`), the manifest, and the SPA fallback for deep links (`curl -fsS`; `/api` routing is the outer Traefik proxy's job per `docs/deployment.md`, not the image's).
- [ ] 7.4 Execute the iOS PWA manual checklist from `docs/deployment.md` on a real iPhone against the deployed instance (or a production preview served over HTTPS with the API available); record date, iOS version, and pass/fail per item in this change's apply notes; verify every item passes or any failure is recorded as a follow-up change.

## Workflow follow-up

- Archive the change (`openspec archive remove-mobile-app`) after review.
- After archive, remove the emptied `openspec/specs/mobile-forms/`, `openspec/specs/mobile-transaction-edit/`, and `openspec/specs/mobile-local-data/` directories if the archive leaves them; verify `openspec validate --specs` passes.
- Redeploy the web image so the Dockerfile change reaches production; run the deploy smoke checklist including the new iOS PWA item.
