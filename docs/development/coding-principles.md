# Coding principles

Engineering judgement rules for agents (and humans) working in this repo: how
to keep implementations minimally complex, where new logic belongs, what to
comment, and how to review your own change before reporting it done.

Every rule here is extracted from this codebase and carries evidence
pointers. This is not a general style guide: platform-specific patterns live
in the app conventions (`apps/web/docs/conventions/`), architectural
constraints in `docs/architecture/invariants.md`, working rules in the
`AGENTS.md` files.

## 1. Minimal complexity

Prefer the simplest implementation that preserves the existing architecture
and invariants. Concretely:

- Search for an existing equivalent before adding an abstraction (web
  `AGENTS.md` → "Code quality rules" and the "don't invent a local
  architecture inside a component" rule): the repo already has query hooks,
  repository DI, error mapping, named value→payload mappers, drawer/dialog
  primitives, and a UI kit. Extending an established pattern beats
  introducing a new one.
- An abstraction must earn its keep at (or clearly foresee) a second call
  site or a real boundary (web conventions §2). One-call-site indirection is
  negative value. Anti-examples from this repo: `completeAuthentication`
  hand-rolling the adopt-if-unowned RPC pair instead of the package owning
  it (`docs/technical-debt.md`); the overlay primitives reaching into
  reka-ui internals for lack of a public seam (same file) - a workaround
  that must stay documented, not a pattern to copy.
- Don't add state, effects, contexts, or memoization "while in there" — each
  has a specific job and cost (web conventions §2).
- Don't split files or components for size; split on boundaries
  (`apps/web/docs/ARCHITECTURE.md` placement decision trees).

## 2. Where new logic goes

Before writing, decide: reuse / composable / component / plain helper /
config data / nothing new. The criteria live in:

- `apps/web/docs/conventions/vue-patterns.md` — composables, computed/watch
  budget, forms, lists, i18n and dates in components.
- `apps/web/docs/ARCHITECTURE.md` — FSD layers and segment placement.

Cross-package rule: logic with no platform dependency that the web worker
and the UI both need belongs in `packages/*` (fetch-family only, invariant
#12) — check `@trata/{api,local-data,money,dates,i18n}` before writing it
twice. Money and date logic ALWAYS goes through the shared packages, never
re-implemented app-side (invariants #2/#14).

## 3. Comments

What this repo comments (keep doing):

- **Why, not what** — constraints the code cannot express: `dialect` and
  `session` exist at runtime but are not part of drizzle's public type, so
  the migrator reaches them through a documented cast
  (`packages/local-data/src/migrate.ts`); the service worker never
  auto-reloads because a reload would lose unsaved form state
  (`apps/web/src/app/register-service-worker.ts`).
- **Design-decision citations** — pure logic and wiring modules carry header
  comments citing their source ("design D2" in
  `apps/web/src/app/layout/BootGate.vue`, "design D4" in
  `apps/web/src/app/repositories.ts`, "ADR-0007" in
  `apps/web/src/app/setup-push-reminders.ts`). A new pure-logic module
  under `shared/lib` gets one naming its design decision.
- **Platform/library gotchas and deliberate workarounds** — why the
  overlay primitives read reka-ui internals
  (`apps/web/src/shared/ui/drawer/DrawerContent.vue`, tracked in
  `docs/technical-debt.md`); why the unit-test setup binds a jsdom
  `Storage` to the bare `localStorage` global
  (`apps/web/src/__tests__/setup.ts`).
- **TODO markers for known debts**, with the debt registered in the area
  `AGENTS.md` or `docs/technical-debt.md` (e.g. the Sentry integration in
  `log-error.ts`).

What not to write: restatements of the code, commented-out code, change
narration ("now we…"), explanations aimed at a reviewer of the current diff.
If a comment documents an architectural DECISION recorded nowhere else, move
the decision to `docs/architecture/invariants.md`, an ADR, or
`docs/assumptions.md` — a decision must not live only in a comment.

Comment language is English; user-facing strings go through vue-i18n keys
(`web-locales` capability, RU product default).

## 4. Self-review before finishing

Run this against your own diff before reporting done; it extends the
Definition of Done in `apps/web/AGENTS.md`:

1. **Watchers** — every `watch` bridges an external system (storage, worker,
   DOM); nothing derives or handles ordinary events there (web conventions
   §2).
2. **State** — nothing stored that is derivable; no parallel mirror of
   query/form/props state (web conventions §2).
3. **Subscriptions** — vee-validate field state is read where it is rendered;
   form roots hold no field subscriptions they do not render (web
   conventions §3).
4. **Boundaries** — UI → query hook → repository only; errors mapped by
   machine `code`, never HTTP status; money converted exactly once in a
   named mapper (invariants #2/#4/#11/#16).
5. **Naming** — kebab-case role-suffixed files; `use*` composables;
   `data-testid` present for user-facing elements.
6. **Complexity** — nothing the task didn't need: no speculative options,
   params, memoization, contexts, or one-caller abstractions (§1).
7. **Conventions debt** — if you had to deviate from a convention or
   established a new pattern, record it: update the conventions doc or
   register the deviation (`docs/technical-debt.md` /
   `docs/architecture/findings.md`) instead of leaving it implicit.
8. **Quality bar** — run the checks `apps/web/AGENTS.md` requires.
