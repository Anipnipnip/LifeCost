# Development Plan and Milestone Gates

## Delivery philosophy

Build a working vertical foundation before adding breadth. Do not ask an agent to implement the entire PRD in one task. Each milestone ends with verification and owner review.

## M0 — Foundation

Goal: runnable monorepo and development baseline.

Deliverables:

- pnpm workspace.
- `apps/web` React/Vite/TypeScript shell.
- `apps/api` Fastify/TypeScript server.
- `apps/worker` independently startable process.
- Shared packages only where needed.
- TypeScript strict configuration.
- Biome.
- Vitest baseline.
- Docker Compose PostgreSQL service.
- `.env.example`.
- Basic CI workflow.
- API health endpoint.
- Minimal branded application shell with no fabricated cost data.

Acceptance:

- Clean dependency install succeeds.
- Web starts and renders.
- API starts and health endpoint responds.
- Worker starts and exits/handles lifecycle cleanly.
- PostgreSQL starts and API/database configuration is documented.
- Lint, typecheck and tests pass.
- CI runs relevant checks.
- No secrets are committed.
- README setup instructions are verified.

M0 explicitly excludes:

- Full domain schema.
- Real global dataset ingestion.
- Authentication.
- Production map integration.
- Cost calculator.
- Salary simulator.

## M1 — Database foundation

- Configure Drizzle and PostgreSQL connection.
- Establish migration workflow.
- Add geography master-data schema.
- Add currencies and cost category foundations.
- Add source/license registry foundations.
- Add repository-level integration tests.
- Document seed-data provenance.

Gate: migrations can be applied and rolled back/recovered according to the chosen migration strategy; schema review approved.

## M2 — Geography and explorer

- Import legally usable country and geography reference data.
- Implement country/city lookup and search.
- Integrate map rendering with approved tile/boundary sources.
- Display coverage status without implying price completeness.
- Add loading/error/empty states.

Gate: geography data source and map terms reviewed; core exploration tested.

## M3 — Cost data foundation

- Implement source adapters.
- Implement raw/staging/normalized/validated workflow.
- Implement provenance and license metadata.
- Implement quality assessments.
- Add ingestion-run observability and idempotency.
- Publish only reviewed, legally usable observations.

Gate: sample dataset passes license, mapping, validation, quality and publication checks.

## M4 — Cost experience and comparison

- City cost endpoints and UI.
- Source and freshness context.
- Comparable category/unit logic.
- City comparison.
- Currency display with dated FX source if approved.

Gate: no silent missing-value substitution; comparison tests cover incompatible units and missing values.

## M5 — Calculator and salary simulation

- Versioned calculation rules.
- Explicit user assumptions and overrides.
- Decimal-safe arithmetic.
- Missing-data behavior.
- Gross/net salary handling and limitations.
- Unit and calculation tests.

Gate: calculations are reproducible and assumptions are visible.

## M6 — Accounts and saved data

- Select auth approach after requirements review.
- Saved locations and simulations.
- User data access/deletion.
- Authorization tests.

Gate: security review of auth/session handling and ownership enforcement.

## M7 — Hardening and deployment

- Accessibility and responsive review.
- Performance profiling.
- Security review.
- Backup/restore and operational runbooks.
- Deployment pipeline and monitoring.
- Production data/license review.

Gate: owner approval before production deployment.

## Task sizing

A task should ideally:

- Change one bounded concern.
- Have explicit acceptance criteria.
- Be independently testable.
- Avoid simultaneous edits by multiple agents to the same files.

## Definition of done

A task is done only when:

- Implementation matches the active scope.
- Tests are added/updated and run.
- Lint and typecheck pass where applicable.
- No accidental unrelated changes remain.
- Docs are updated when needed.
- Limitations and unverified behavior are disclosed.
- Owner has reviewed the diff.
