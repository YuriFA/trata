# Spec Delta

## REMOVED Requirements

### Requirement: Declarative form state for non-trivial forms

**Reason**: The mobile app is removed (ADR-0009). The web app's forms are
governed by the web-screens capability and the web conventions docs.

**Migration**: None. The capability is retired with the mobile app; no
other client implements it.

### Requirement: Client validation gates submission and errors are visible

**Reason**: The mobile app is removed (ADR-0009).

**Migration**: None. Web forms are covered by the web-screens capability.

### Requirement: Server and repository errors surface by error code

**Reason**: The mobile app is removed (ADR-0009). Code-keyed error
mapping remains a cross-cutting invariant for the web app.

**Migration**: None. The web app surfaces repository errors by code per
the web-screens capability and the API error invariant.

### Requirement: No duplicate submission while pending

**Reason**: The mobile app is removed (ADR-0009).

**Migration**: None.

### Requirement: Money form fields parse to minor units

**Reason**: The mobile app is removed (ADR-0009). The minor-units money
invariant and the web-screens canonical amount-entry behavior cover the
web app.

**Migration**: None.

### Requirement: Bottom Sheet forms separate container from form

**Reason**: The mobile app is removed (ADR-0009). The web app's
viewport-aware drawer presentation is specified by the web-screens
capability (Mobile overlay presentation).

**Migration**: None.

### Requirement: Deliberate form lifecycle and reset

**Reason**: The mobile app is removed (ADR-0009).

**Migration**: None.

### Requirement: Form behavior is test-covered

**Reason**: The mobile app is removed (ADR-0009).

**Migration**: None. Web test coverage expectations live in
`apps/web/AGENTS.md`.
