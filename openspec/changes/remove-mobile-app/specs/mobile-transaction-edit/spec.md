# Spec Delta

## REMOVED Requirements

### Requirement: Transaction rows open the edit sheet

**Reason**: The mobile app is removed (ADR-0009). Transaction editing on
the web is governed by the web-screens capability.

**Migration**: None. The capability is retired with the mobile app.

### Requirement: Edit form contents per transaction type

**Reason**: The mobile app is removed (ADR-0009).

**Migration**: None. The web edit dialog is covered by the web-screens
capability.

### Requirement: Amount input formatting

**Reason**: The mobile app is removed (ADR-0009). Web amount entry follows
the web-screens canonical amount-entry behavior.

**Migration**: None.

### Requirement: Saving edits uses version-checked update

**Reason**: The mobile app is removed (ADR-0009). Version-checked updates
remain a transactions-capability rule and a client-side concern of
`@trata/local-data`, specified by the sync-protocol capability.

**Migration**: None.

### Requirement: Delete requires confirmation

**Reason**: The mobile app is removed (ADR-0009). Web confirmations are
covered by the web-screens Mobile overlay presentation requirement.

**Migration**: None.
