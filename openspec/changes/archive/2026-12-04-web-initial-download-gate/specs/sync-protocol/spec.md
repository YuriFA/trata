# Spec Delta

## ADDED Requirements

### Requirement: Initial-download completion signal

The sync engine SHALL persist in the local database whether a pull phase has ever run to completion (the server reported the client fully caught up) against this database, and SHALL expose that flag through its state and every run outcome. The flag SHALL be set only when a pull phase completes normally within a run. A run whose push phase was not clean, whose pull stopped on a transport failure, or that paused for re-authentication SHALL leave the flag unchanged.

#### Scenario: Fresh database before the first pull

- **WHEN** the engine starts over a database that has never completed a pull
- **THEN** the exposed flag is false and remains false after a run that cannot reach the server

#### Scenario: First pull completes

- **WHEN** a run's pull phase reaches the end of the server's change stream
- **THEN** the flag becomes true and stays true across application restarts

#### Scenario: Pull interrupted by a transport failure

- **WHEN** a run's pull phase stops on a transport error before the end of the stream
- **THEN** the flag is unchanged and the next run resumes from the stored cursor

#### Scenario: Push phase not clean

- **WHEN** a run's push phase fails at the transport level so that no pull runs
- **THEN** the flag is unchanged

### Requirement: Completion signal reset semantics

Wiping the local data or rebinding the database to a different owner SHALL reset the initial-download completion flag, because the resulting database is empty. A household rebase SHALL preserve the flag, because the rebased device already holds the user's records and only re-synchronizes them.

#### Scenario: Local data wiped

- **WHEN** the local data is wiped or the database is rebound to a different owner
- **THEN** the flag is reset to false

#### Scenario: Household rebase keeps the flag

- **WHEN** the device rebases into a new household while carrying its data
- **THEN** the flag is preserved
