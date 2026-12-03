# ADR 0002 — Dataset-First, API-Enhanced Data Strategy

- Status: Accepted
- Date: 2026-12-02

## Context

City-level cost data is fragmented, unevenly available, and often subject to licensing constraints. Relying exclusively on a live API would make coverage and reliability dependent on a small number of providers.

## Decision

Build a source registry and normalized internal dataset. Use bulk datasets as a foundation, APIs/feeds for updates, and reviewed manual entry for selected gaps. Store provenance and preserve historical observations.

## Consequences

Positive:

- Provider changes are isolated behind adapters.
- Data can be validated and quality-assessed before publication.
- Historical observations are preserved.

Trade-offs:

- Import pipelines and source governance require upfront work.
- Coverage will remain uneven and must be communicated honestly.
