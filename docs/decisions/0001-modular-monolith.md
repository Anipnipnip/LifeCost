# ADR 0001 — Modular Monolith

- Status: Accepted
- Date: 2026-12-02

## Context

LifeCost needs clear domain boundaries but is an early-stage product with limited operational capacity. Microservices would add deployment, networking, observability and data-consistency overhead before scale requires them.

## Decision

Use a modular monolith with separate web, API and worker processes. Backend domain modules share one PostgreSQL database through controlled module boundaries.

## Consequences

Positive:

- Simpler local development and deployment.
- Shared transactions where needed.
- Clear module ownership without distributed-system overhead.

Trade-offs:

- Module boundaries require discipline.
- A single database remains a shared operational dependency.

Revisit only when measured scaling or team constraints justify it.
