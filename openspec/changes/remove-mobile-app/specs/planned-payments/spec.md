# Spec Delta

## MODIFIED Requirements

### Requirement: Sync participation

Planned payments SHALL be first-class sync entities: every server-side
mutation — including the plan advancement performed by automatic
confirmation — SHALL append to the change log in the same transaction
(deletes as tombstones); sync push SHALL apply creates, updates, and
deletes with the same validation and ownership rules as the REST API,
under base-version compare-and-swap semantics; sync pull SHALL deliver
planned payment upserts and tombstones so devices converge.

A planned payment pushed for an account or category that is not among
the user's live records (for example, the category was deleted on
another device while the plan was recorded offline) SHALL be reported as
a per-item error with an account-not-found or category-not-found code.
Per the sync protocol's per-item result rules, the plan SHALL NOT be
applied and SHALL NOT be silently discarded: it stays queued on the
device, is retried under the standard backoff, does not become a sync
conflict, and the user's data is preserved until the user edits or
deletes the plan locally — the same handling a transaction referencing a
remotely deleted account or category receives today.

#### Scenario: Plan created offline converges

- **WHEN** a planned payment is created offline on a device and later synchronized
- **THEN** the plan exists on the server under its client-generated id, and another device pulling the changes shows it with the same next-due date

#### Scenario: Plan advancement from automatic confirmation converges

- **WHEN** the server's automatic confirmation advances a plan and creates a transaction
- **THEN** devices pulling afterwards receive both the plan upsert and the new transaction, with no possibility of confirming the same occurrence twice

#### Scenario: Offline plan referencing a deleted category

- **WHEN** a device records a planned payment offline referencing category X, category X is deleted and synchronized by another device, and the offline device then pushes the plan
- **THEN** the push yields a per-item category-not-found error, the plan is not applied but remains queued and retried per the sync protocol's backoff without entering conflict resolution, and no data is lost silently

## ADDED Requirements

### Requirement: Normalized monthly total

The normalized monthly total of a set of live plans SHALL convert each
plan's amount (integer minor units) to a monthly figure - monthly as-is,
yearly divided by 12, weekly multiplied by 52/12, daily multiplied by
365/12 - rounded half-up per plan, and sum the results. The total SHALL
never pass through a floating-point representation of money.

#### Scenario: Monthly normalization

- **WHEN** the user has an expense plan of 599,00 ₽ monthly and another of 6 000,00 ₽ yearly
- **THEN** the plans summary shows 2 plans totaling 1 099,00 ₽/мес

#### Scenario: Per-plan rounding

- **WHEN** two yearly plans of 10 001,00 ₽ each are normalized
- **THEN** each contributes 833,42 ₽ per month after rounding, the total is 1 666,84 ₽ per month, and it differs from rounding the combined yearly amount once (1 666,83 ₽)
