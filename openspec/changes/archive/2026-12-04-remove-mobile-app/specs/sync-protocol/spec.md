# Spec Delta

## ADDED Requirements

### Requirement: Per-record version and sync state

Each locally stored record SHALL carry a local revision (`version`) and the
last server-confirmed revision (`server_version`). A record is CLEAN iff
the two are equal and DIRTY iff the local revision is greater. A local
mutation SHALL increment only the local revision. On server confirmation
the server-confirmed revision SHALL be set to the returned revision; the
record stays DIRTY while other pending operations for it remain, otherwise
both revisions are aligned and the record is CLEAN.

#### Scenario: Offline edits keep the record dirty

- **WHEN** a record confirmed at server revision 5 is edited twice offline
- **THEN** its local revision is 7, its server-confirmed revision is 5, and it is DIRTY

#### Scenario: Clean after the last confirmation

- **WHEN** the last pending operation for a record is confirmed with server revision 7
- **THEN** the server-confirmed revision and the local revision both equal 7 and the record is CLEAN

#### Scenario: Coalesced confirmation realigns the local revision

- **WHEN** three offline edits (local revision 8, server-confirmed revision 5) are pushed as a single coalesced operation and the server confirms it at revision 6
- **THEN** the local revision is set to 6 to match the server-confirmed revision and the record is CLEAN, not left dirty at 8 despite the queue being empty

### Requirement: Pending operation for every local mutation

Every local create, update, or delete SHALL atomically persist both the
record change and a pending sync operation in one local transaction. A
pending operation SHALL carry a unique operation id, the entity and record
id, the operation kind (upsert or delete), the full record payload, and
the base revision captured at creation time (the last server-confirmed
revision, never the local revision).

#### Scenario: Mutation and queue write are atomic

- **WHEN** a mutation is interrupted before the sync operation is durably recorded
- **THEN** neither the record change nor the queued operation exists; a changed record never exists without its pending operation

#### Scenario: Base revision is captured at creation

- **WHEN** an operation is created while the server-confirmed revision is 5 and the record is later edited again, raising the local revision to 7
- **THEN** the operation still carries base revision 5

### Requirement: Confirmed operations are removed individually

The sync queue SHALL remove exactly those operations the server confirmed
as applied, matched by operation id. An operation created while an earlier
operation for the same record is still in flight SHALL remain pending and
SHALL NOT be removed by the confirmation of that earlier operation.

#### Scenario: Edit during in-flight push

- **WHEN** operation A for a record at server-confirmed revision 5 is being pushed, the user edits the record (creating operation B), and the server confirms A as applied at revision 6
- **THEN** only A is removed from the queue, the record's server-confirmed revision becomes 6, its local revision stays 7, and B remains pending

### Requirement: Coalescing unsent operations

Before a push, multiple not-yet-sent operations for the same record SHALL
be coalesced into one operation carrying the full current record state,
the base revision of the first operation in the group, and a stable
operation id reused across retries. Operations created during an in-flight
push form a new group and are not coalesced with it. A record created and
deleted locally without ever being confirmed by the server SHALL leave no
pending operation.

#### Scenario: Three offline edits push as one operation

- **WHEN** a record is edited three times offline and then synchronized
- **THEN** a single operation containing the final state is pushed with the base revision captured before the first edit

#### Scenario: Create then delete before first sync

- **WHEN** a category is created and deleted offline before any synchronization
- **THEN** no operation for it exists in the queue and nothing is ever sent for it
