# Spec Delta

## MODIFIED Requirements

### Requirement: Sync participation

Debtors and debt operations SHALL be first-class sync entities: every
server-side mutation SHALL append to the change log in the same transaction
(deletes as tombstones); sync push SHALL apply creates, updates, and
deletes with the same validation and ownership rules as the REST API,
under base-version compare-and-swap semantics; sync pull SHALL deliver
debtor and debt operation upserts and tombstones so devices converge on the
same derived balances. A debtor-name collision on sync push SHALL be
reported as a per-item already-exists error (the same treatment a category
name collision receives), without aborting the batch.

A sync delete of a debtor SHALL cascade exactly like the REST delete: the
debtor's live operations are tombstoned in the same transaction, the delete
item is reported as applied, and pulling devices receive tombstones for
both the debtor and its operations.

A debt operation pushed for a debtor that is not among the user's live
debtors (for example, the debtor was deleted on another device while the
operation was recorded offline) SHALL be reported as a per-item error with
a debtor-not-found code. Per the sync protocol's per-item result rules, the
operation SHALL NOT be applied and SHALL NOT be silently discarded: it
stays queued on the device, is retried under the standard backoff, does not
become a sync conflict, and the user's data is preserved until the user
edits or deletes the operation locally — the same handling a transaction
referencing a remotely deleted account or category receives today.

#### Scenario: Debt created offline converges

- **WHEN** a debtor and a debt operation are created offline on a device and later synchronized
- **THEN** both records exist on the server under their client-generated ids, and another device pulling the changes derives the same balance

#### Scenario: Delete propagates as a tombstone

- **WHEN** a debt operation is deleted on one device
- **THEN** the change log records a tombstone and other devices stop including the operation in derived balances after pulling

#### Scenario: Sync create with a taken debtor name

- **WHEN** a sync push creates a debtor whose name another live debtor of the user already has
- **THEN** that item is reported as a per-item already-exists error and the rest of the batch is unaffected

#### Scenario: Sync delete of a debtor cascades

- **WHEN** a sync push delivers a delete for a debtor that has live debt operations
- **THEN** the item is reported as applied, the debtor and its live operations are tombstoned in one transaction, and pulling devices receive tombstones for both

#### Scenario: Offline operation for a debtor deleted on the server

- **WHEN** a device records a debt operation offline for debtor X, debtor X is deleted and synchronized by another device, and the offline device then pushes the operation
- **THEN** the push yields a per-item debtor-not-found error, the operation is not applied but remains queued and retried per the sync protocol's backoff without entering conflict resolution, and no data is lost silently
