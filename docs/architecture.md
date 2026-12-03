# System Architecture

## 1. Architectural style

Use a **modular monolith** with separate runtime processes for:

- Web frontend.
- HTTP API.
- Background worker.
- PostgreSQL database.

The API and worker may share domain/application packages and database access code, but they run independently. Avoid distributed services until a measured need exists.

## 2. Technology baseline

- React + Vite + TypeScript
- React Router
- TanStack Query
- Tailwind CSS + shadcn/ui
- Node.js + Fastify + TypeScript
- Zod
- OpenAPI
- PostgreSQL + Drizzle ORM
- pnpm workspaces
- Vitest + Playwright
- Biome
- Docker Compose
- GitHub Actions

## 3. Proposed repository layout

```text
lifecost/
├── apps/
│   ├── web/                 # React application
│   ├── api/                 # Fastify HTTP API
│   └── worker/              # background jobs and ingestion
├── packages/
│   ├── contracts/           # shared schemas and API contracts
│   ├── database/            # Drizzle schema, migrations, repositories
│   └── config/              # shared TypeScript/tooling configuration
├── docs/
│   ├── decisions/
│   └── ...
├── assets/
│   └── brand/
├── tests/
│   └── e2e/
├── .github/workflows/
├── AGENTS.md
├── compose.yaml
├── package.json
├── pnpm-workspace.yaml
└── .env.example
```

Adapt to the actual repository if it already contains a valid structure. Do not create empty packages without a near-term purpose.

## 4. Backend module boundaries

1. Geography — countries, regions, cities and external location mappings.
2. Cost Categories — taxonomy and measurement definitions.
3. Data Sources — source registry, dataset metadata and license metadata.
4. Price Observations — immutable normalized observations.
5. Data Ingestion — import orchestration and source adapters.
6. Data Quality — validation, freshness, completeness and assessments.
7. Currency — currencies and dated exchange rates.
8. Comparison — compatibility checks and comparison responses.
9. Calculator — expense estimation from explicit assumptions.
10. Simulation — salary and remaining-balance scenarios.
11. Users — identity and authentication when introduced.
12. Saved Data — saved locations and simulations.
13. Admin — protected operational workflows.

Each module should own its domain logic and expose application interfaces to other modules. Avoid direct cross-module table manipulation where a module API/repository boundary is practical.

## 5. Layering

Within a module, use pragmatic separation:

- Domain: entities, invariants, calculations and policies.
- Application: use cases and orchestration.
- Infrastructure: database repositories, provider adapters and external I/O.
- Presentation: HTTP routes, request/response mapping.

Do not create layers or interfaces that have no meaningful purpose. Keep framework-specific code at the edges.

## 6. Data flow

```text
External dataset / official API / reviewed admin input
                     |
              Source adapter
                     |
                Raw import
                     |
                  Staging
                     |
       Mapping + normalization + validation
                     |
             Quality assessment
                     |
             Publication review
                     |
            Published observations
                     |
       API -> comparison / calculator / UI
```

Raw and published records must remain separate. Public endpoints must not expose raw import payloads or staging records.

## 7. Worker responsibilities

- Run scheduled or manually triggered ingestion jobs.
- Record job status, start/end times, counts and errors.
- Retry transient failures with bounded retry policy.
- Keep source-specific adapters isolated.
- Ensure idempotent processing.
- Do not let one source failure stop unrelated source jobs.
- Preserve rejected rows with rejection reasons when retention is legally permitted.

n8n may trigger workflows or notifications later. Core parsing, normalization, validation and publication logic belongs in application code, not exclusively in n8n.

## 8. Database and calculations

- PostgreSQL is the source of truth.
- Use migrations for schema changes.
- Use decimal-safe numeric handling for money and rates.
- Preserve source currency and original measurement.
- Store UTC timestamps.
- Version calculator/simulation logic.
- Never overwrite observation history during refresh.

## 9. Map architecture

MapLibre GL JS is the preferred rendering candidate. Keep:

- Map UI and interaction.
- Geographic boundary datasets.
- Tile provider configuration.
- Attribution and licensing.

as separable concerns. Do not assume a tile provider or boundary dataset is free for every use case.

## 10. Caching

Cache only where invalidation is understood:

- Country and geography metadata: long-lived, invalidated on master-data updates.
- Published city costs: keyed to publication/data version.
- FX rates: keyed by provider and rate timestamp.
- Calculator/simulation responses: do not share-cache user-specific inputs.

## 11. Error handling and observability

- Use a consistent API error envelope.
- Log structured events with correlation/request IDs.
- Do not log secrets or sensitive user inputs.
- Distinguish validation, not-found, conflict, rate-limit, and internal errors.
- Worker logs must include job/run identifiers.
