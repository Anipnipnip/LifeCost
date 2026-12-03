# Testing Strategy

## Principles

Test domain behavior and failure states, not just happy-path rendering. Do not fabricate external service success in integration claims.

## Unit tests — Vitest

Test:

- Zod request and configuration schemas.
- Unit and period compatibility.
- Currency conversion calculations.
- Decimal-safe expense calculations.
- Salary/savings scenarios.
- Data normalization and validation.
- Quality score/label rules.
- Missing, stale and conflicting observation behavior.

## API integration tests

Test:

- Health endpoint.
- Validation errors.
- Not-found behavior.
- Repository/database behavior.
- Pagination.
- Authorization for protected routes when introduced.
- Error envelope consistency.
- No leakage of raw/staging records.

Use an isolated test database or controlled test environment.

## Frontend tests

Test:

- Loading, empty, partial, error and unavailable states.
- Search and navigation.
- Comparison compatibility messaging.
- Calculator input validation and result assumptions.
- Keyboard accessibility for key controls.

## End-to-end — Playwright

Core journeys:

- Open explorer and search a country.
- Open a supported city.
- Inspect source/freshness context.
- Compare cities with partial data.
- Run a calculator scenario.
- Verify anonymous browsing is possible.

Use deterministic fixtures clearly marked as test fixtures. Never mistake fixtures for production data.

## Quality gates

Before a milestone is considered complete:

- Tests pass.
- Typecheck passes.
- Lint/format check passes.
- Build succeeds.
- Critical flows have coverage.
- Failures are reported honestly.

## Data tests

- Idempotent re-import.
- Duplicate detection.
- Invalid currency/unit rejection.
- Unknown city mapping.
- Historical observation preservation.
- Conflicting source retention.
- License-blocked dataset cannot be published.
