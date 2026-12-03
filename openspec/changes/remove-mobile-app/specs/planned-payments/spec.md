# Spec Delta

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
