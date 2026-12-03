# app-version Specification

## Purpose

Runtime build identification: how running components report which build
they are, so an operator can see the deployed version without server
access and detect front/back version drift.

## Requirements

### Requirement: API reports its build version

The API SHALL carry a build version string, set from the image build
(`sha-<short>` tag of the deployed commit), and report it in the health
payload. Builds made without the version argument (local runs, tests)
SHALL report `dev`.

#### Scenario: Deployed build reports its commit

- **WHEN** a binary built with the image's version argument serves
  `GET /api/health`
- **THEN** the response carries that version string alongside the status

#### Scenario: Unversioned build reports dev

- **WHEN** the API runs from a plain `go run`/test build with no version
  argument
- **THEN** the health payload reports `dev`

### Requirement: Web logs build versions at startup

On startup the web app SHALL log its own build version to the browser
console, and SHALL additionally fetch the API's version from
`/api/health` and include it in the same console output when reachable.
When the API is unreachable, the app SHALL still log its own version and
otherwise start normally.

#### Scenario: Console line shows both versions

- **WHEN** the app starts and the API is reachable
- **THEN** one console line reports the web build version and the API
  build version

#### Scenario: Offline start logs the web version only

- **WHEN** the app starts while the API is unreachable
- **THEN** the console reports the web build version and startup proceeds
  without error

### Requirement: Web settings page displays build versions

The web settings page SHALL display the running web build version in
the UI, and SHALL additionally display the API build version from the
health payload as a secondary line when the API is reachable. When the
API is unreachable, the API version line SHALL be absent without an
error state. The display SHALL be available to unauthenticated users,
and the boot console line SHALL remain unchanged.

#### Scenario: Deployed build shows its version

- **WHEN** the user opens the settings page on a build produced with the
  image's version argument
- **THEN** the about-app section shows that build's version string (`sha-<short>`)

#### Scenario: API version appears as a secondary line

- **WHEN** the settings page is open and the API is reachable
- **THEN** the API's build version is displayed as a secondary, muted line
  next to the web version

#### Scenario: API version line absent when offline

- **WHEN** the settings page is open and the API is unreachable
- **THEN** the API version line is absent and no error state is shown

#### Scenario: Anonymous user sees the version display

- **WHEN** an unauthenticated user opens the settings page
- **THEN** the about-app section with the version display is visible
