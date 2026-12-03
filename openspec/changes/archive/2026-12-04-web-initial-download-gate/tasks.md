# Tasks

## 1. Engine: initial-download completion flag

- [x] 1.1 Add durable initial download metadata and one-time startup classification (legacy owned database with live data vs. pending). Verify legacy data stays available, an unowned database is not exempt, and wipe or rebind clears the exemption and any progress so partial data cannot make a database exempt on restart.
- [x] 1.2 Atomically commit initial download progress or completion with each page and its cursor. Verify `sync-engine.test.ts` covers: failure leaves the flag unchanged, terminal page (including an empty stream) sets it durably, a mid-pull failure resumes at the stored cursor, and failed push does not complete the download.
- [x] 1.3 Expose initial download state in engine snapshots, durable completion and `pullCaughtUp` in run outcomes, and the latest outcome in state. Verify listeners see progress before the final page and observe the completion change.
- [x] 1.4 Preserve the gate state but reset progress on household rebase; verify in `rebase.test.ts` and run the local-data test suite.

## 2. Run policy: skipped-run reporting

- [x] 2.1 Add an optional `onRunSkipped?(reason)` option to `createSyncRunPolicy`, invoked when `gatedRun` returns before `engine.run` (household check rejected); verify `run-policy.test.ts` asserts the callback fires on a rejected check and never on a normal run, and that omitting it changes nothing.

## 3. Web: explicit database open failure

- [x] 3.1 In `local-db-worker.ts` wrap `boot()` in try/catch and post `{ type: LOCAL_DB_ERROR_SIGNAL, message }` on failure; add the signal constant to `local-db-api.ts`; verify a worker-side unit test (or the existing worker harness) observes the message when `openLocalDatabase` is made to throw.
- [x] 3.2 In `local-db.ts` accept the error message in the boot listener, reject the boot promise, set `bootState` to `'db-error'`, and map the `Worker` `error` event to the same state; verify a `local-db` test: boot rejects with the message, state is `db-error`, and the repository proxy rejects instead of hanging.
- [x] 3.3 Add the `db-error` branch to `BootGate.vue` (title, description, reload) mirroring `db-busy`; add `boot.dbErrorTitle` / `boot.dbErrorDescription` to `ru.json` and `en.json`; verify a BootGate component test renders the branch with the reload action and that `web` i18n key-parity tests pass.

## 4. Web: controller surface for the gate

- [x] 4.1 Classify the database before the web worker announces it is ready, and expose its initial state, page-by-page updates and skipped runs through the controller. Verify worker and controller tests cover startup classification, live progress, completion, and skipped runs on rejected household checks.

## 5. Web: initial download gate

- [x] 5.1 Create `apps/web/src/app/layout/InitialDownloadGate.vue` implementing the three sub-states (downloading with a cumulative `pulled` counter, failed with Retry and Sign out, hidden otherwise) from `useAuthStore().isAuthenticated` and the controller surface; add `initialDownload.*` keys to `ru.json` and `en.json`; verify component tests: hidden when anonymous, hidden when the flag is true, downloading after login on a fresh flag, failed after a not-caught-up outcome or a skipped run, Retry calls `runNow(true)`, Sign out calls `logout`.
- [x] 5.2 Mount the gate inside `BootGate`'s ready slot in `AppShell.vue` around the sidebar and `RouterView`, leaving prerequisite choice dialogs available. Verify an AppShell test asserts the data screens are absent during the gate and present after completion or when legacy data is exempt.
- [x] 5.3 Verify a fresh sign-in in E2E: hold the second pull page, check the gate and live progress before the accounts screen renders, then release the page and check the downloaded accounts. Cover interrupted pull and Retry or Sign out. Run `pnpm test:e2e`.

## 6. Integration checks

- [x] 6.1 Run `pnpm -F @trata/local-data type-check && pnpm -F @trata/local-data test`, mobile `type-check` + `test`, web `type-check` + `lint` + `test`, root `pnpm arch:check` and `pnpm knip`; verify all green and no new unused exports.
- [x] 6.2 Manual check in a clean browser profile: sign in online and observe the gate until data appears; then repeat with the network cut right after login and confirm the failed state, Retry, and Sign out behave per spec; record the observation in the change notes.

## Verification notes

- Fresh Chrome sessions at a phone viewport, using the production build and mocked backend: the count advanced before the final page arrived, Retry completed the download after a connection failure, and signing out while offline kept the account already saved on-device.
- The production PWA regression test downloads an account at first sign-in and verifies it after an offline page reload. The original symptom was not reproduced on a real iPhone during this change.
