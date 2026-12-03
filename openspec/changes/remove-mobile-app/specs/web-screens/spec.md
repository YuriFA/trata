# Spec Delta

## REMOVED Requirements

### Requirement: Mobile parity principle

**Reason**: The mobile app that served as the reference for the shared
feature set is removed (ADR-0009). Parity is now between the web app's own
viewport layouts, not with another application.

**Migration**: `web-screens` requirement "Responsive interface principle"
(added by this change); the navigation and overlay scenarios carry over
unchanged.

## ADDED Requirements

### Requirement: Responsive interface principle

The web app is the product's single client and SHALL offer the same domain
actions on every viewport: below 768px through the mobile navigation shell
and bottom-sheet drawers, at 768px and wider through the desktop sidebar
and centered dialogs. Navigation SHALL be web-native (routes, deep links,
working back button) at every viewport rather than modal-only flows.

#### Scenario: Parity of actions across viewports

- **WHEN** a domain action (create, edit, delete, confirm, resolve) is
  available for a feature on the desktop layout
- **THEN** the equivalent action is available on the phone layout for that
  feature

#### Scenario: Web-native navigation

- **WHEN** the user moves between screens or opens a detail view
- **THEN** navigation uses web routes (deep-linkable, back-button working)
  rather than modal-only flows

#### Scenario: Viewport-aware overlay presentation

- **WHEN** the same overlay surface (for example, debtor history) is opened
  on a phone viewport and on a desktop viewport
- **THEN** it is presented as a bottom-sheet drawer on the phone and as a
  centered dialog on the desktop
