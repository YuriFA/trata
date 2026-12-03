# Spec Delta

## ADDED Requirements

### Requirement: Initial download gate

While the user is authenticated and the initial pull is incomplete, the app SHALL show a blocking download state instead of the data screens, except for existing installations covered by the upgrade rule below. The download state SHALL show progress as pages of records are saved and SHALL dismiss as soon as the pull completes.

#### Scenario: First login on a fresh device

- **WHEN** a user signs in on a device whose local database has never completed a pull
- **THEN** the loading state replaces the data screens until the initial pull completes

#### Scenario: Pull completes

- **WHEN** the initial pull finishes while the gate is shown
- **THEN** the gate disappears and the data screens show the downloaded records

#### Scenario: Authenticated device that already downloaded

- **WHEN** a user whose database has already completed a pull signs in again or restores a session
- **THEN** the gate is not shown and the data screens render immediately

#### Scenario: Anonymous device

- **WHEN** the app runs without an authenticated session
- **THEN** the gate is never shown regardless of the database's pull state

#### Scenario: Paginated pull shows progress before completion

- **WHEN** the first page of a multi-page download is saved and another page is still pending
- **THEN** the loading state reflects the records already downloaded without waiting for the full pull to finish

### Requirement: Upgrade preserves access to existing local data

An owned web database with local user data at upgrade SHALL remain usable while syncing in the background even without a recorded first-pull completion. This exemption SHALL be based on the data present at upgrade, not data received by a later partial pull, and SHALL be removed when local data is cleared or rebound to a different owner.

#### Scenario: Existing data remains available after upgrade

- **WHEN** a signed-in user upgrades with an owned database containing local data and no recorded first-pull completion
- **THEN** the app shows that local data without waiting for a pull

#### Scenario: Restart during a partial download

- **WHEN** a fresh or cleared database has saved some pages, the pull is interrupted, and the user restarts and restores the session
- **THEN** the gate remains required until the pull completes

### Requirement: Gate recovery when the download fails

When a sync run attempted while the gate is shown fails to reach the server, the gate SHALL present a visible failure message with a retry action and a sign-out action. Retry SHALL run a full sync cycle immediately. Sign-out SHALL keep the local data, end the authenticated session, and dismiss the gate. The gate SHALL NOT dismiss itself on a failed run.

#### Scenario: Download interrupted by lost connectivity

- **WHEN** the user loses connectivity before the initial pull completes
- **THEN** the gate shows the failure message with retry and sign-out actions instead of an empty data screen

#### Scenario: Retry after connectivity returns

- **WHEN** the user triggers retry with connectivity restored
- **THEN** a full sync cycle runs immediately and the gate dismisses once the pull completes

#### Scenario: Sign out from the gate

- **WHEN** the user chooses sign-out on the failed gate
- **THEN** the session ends, local data is kept, the gate dismisses, and the app continues in anonymous mode

### Requirement: Local database open failure

When the local database cannot be opened at startup, the app SHALL present an explicit boot state stating that the local database could not be opened, with a reload action, instead of leaving data screens pending indefinitely or rendering an empty state. Repository access SHALL fail with an error rather than hang.

#### Scenario: Database fails to open

- **WHEN** the local database worker or the embedded SQLite engine fails to initialize at startup
- **THEN** the app shows the open-failure boot state with a reload action and no data screen renders

#### Scenario: Reload after failure

- **WHEN** the user triggers the reload action on the open-failure state
- **THEN** the application restarts its boot sequence
