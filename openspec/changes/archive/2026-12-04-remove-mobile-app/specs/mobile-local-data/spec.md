# Spec Delta

## REMOVED Requirements

### Requirement: Local database is the source of truth

**Reason**: The mobile app is removed (ADR-0009). The same behavior for
the remaining client is specified by the web-local-data capability
(Local-first data operation).

**Migration**: `web-local-data` requirement "Local-first data operation".

### Requirement: User operations never require the network

**Reason**: The mobile app is removed (ADR-0009). Covered by the
web-local-data "Local-first data operation" requirement (offline mutation
scenario).

**Migration**: `web-local-data` requirement "Local-first data operation".

### Requirement: Domain rules enforced locally

**Reason**: The mobile app is removed (ADR-0009), but the local
enforcement of backend domain rules is a property of the shared
`@trata/local-data` repositories that the web app depends on.

**Migration**: `web-local-data` requirement "Domain rules enforced
locally" (added by this change).

### Requirement: Version and sync state per record

**Reason**: The mobile app is removed (ADR-0009), but per-record revision
tracking is a property of the shared local data layer and the client half
of the sync protocol.

**Migration**: `sync-protocol` requirement "Per-record version and sync
state" (added by this change).

### Requirement: Pending operation for every mutation

**Reason**: The mobile app is removed (ADR-0009), but the atomic
record-plus-outbox write is a property of the shared local data layer and
the client half of the sync protocol.

**Migration**: `sync-protocol` requirement "Pending operation for every
local mutation" (added by this change).

### Requirement: Confirmed operations are removed individually

**Reason**: The mobile app is removed (ADR-0009); the behavior is the
client half of the sync protocol's batched push.

**Migration**: `sync-protocol` requirement "Confirmed operations are
removed individually" (added by this change).

### Requirement: Coalescing unsent operations

**Reason**: The mobile app is removed (ADR-0009); the behavior is the
client half of the sync protocol's batched push.

**Migration**: `sync-protocol` requirement "Coalescing unsent operations"
(added by this change).

### Requirement: Sync status visibility

**Reason**: The mobile app is removed (ADR-0009). The web app's sync
status and failing-operation surfacing is specified by the web-local-data
capability (Sync status visibility and conflict surfacing), which is a
superset of this requirement.

**Migration**: `web-local-data` requirement "Sync status visibility and
conflict surfacing".

### Requirement: Home screen data behavior

**Reason**: The mobile home screen is removed with the mobile app
(ADR-0009). The web dashboard is specified by the web-screens capability
(Dashboard screen, Dashboard period navigation).

**Migration**: `web-screens` requirements "Dashboard screen" and
"Dashboard period navigation".

### Requirement: Income screen data behavior

**Reason**: The mobile income screen is removed with the mobile app
(ADR-0009). The web app covers income overview through the analytics
screens and income creation through the unified transaction flow; a
dedicated income overview screen is a non-goal of this change.

**Migration**: `web-screens` "Analytics screens" and "Quick income entry";
the `analytics` capability.

### Requirement: Debts screen behavior

**Reason**: The mobile debts screen is removed with the mobile app
(ADR-0009). Debts domain behavior is specified by the debts capability and
the web debts screens by the web-screens capability.

**Migration**: `debts` capability; `web-screens` requirement "Debts
screens".

### Requirement: Plans screen data behavior

**Reason**: The mobile plans screen is removed with the mobile app
(ADR-0009). Plan domain behavior is specified by the planned-payments
capability and the web plans screens by the web-screens capability. The
monthly normalization rule is re-homed.

**Migration**: `planned-payments` requirement "Normalized monthly total"
(added by this change); `web-screens` requirement "Plans screens".

### Requirement: Planned payment reminders

**Reason**: On-device scheduled notifications are a mobile-app mechanism
removed with the app (ADR-0009). The web app delivers plan reminders over
Web Push, specified by the web-push capability.

**Migration**: `web-push` capability (Reminder dispatch timing, Web device
opt-in). Reminders without signing in are not offered on the web; this is
an accepted consequence recorded in ADR-0009.

### Requirement: Archived categories in local data

**Reason**: The mobile app is removed (ADR-0009). The identical local
mirror behavior is specified by the web-local-data capability (Local
category archive and cascade semantics).

**Migration**: `web-local-data` requirement "Local category archive and
cascade semantics".

### Requirement: Account-less cashflow records in local data

**Reason**: The mobile app is removed (ADR-0009). The identical local
mirror behavior is specified by the web-local-data capability (Account-less
cashflow in the local mirror).

**Migration**: `web-local-data` requirement "Account-less cashflow in the
local mirror".
