# AGENTS.md — LifeCost Engineering Rules

You are an implementation agent working on LifeCost. The repository owner reviews changes before commits, merges, or deployment.

## 1. Read before acting

Before editing:

1. Read this file.
2. Read `README.md`, `PACKAGE-STATUS.md`, and `docs/development-plan.md`.
3. Read `docs/prd.md` for product intent.
4. Read the technical document relevant to your task.
5. Inspect the current repository and existing implementation.

Do not assume that a proposed structure exists. Do not recreate or overwrite existing files without inspecting them.

## 2. Product invariants

- Never fabricate prices, statistics, source citations, coverage, or freshness.
- Missing data is `unavailable`/`null`, never numeric zero.
- Every published price observation must retain its source and provenance.
- Keep actual prices, CPI, PPP/PLI, household expenditure statistics, and FX rates as distinct data concepts.
- Preserve historical observations. Do not silently overwrite prior values.
- Never silently average conflicting source observations.
- Show units, currency, period, and observation date where applicable.
- Label estimates and assumptions clearly.
- Do not present the salary simulator as official tax or financial advice.
- Global country navigation does not imply complete city-level data worldwide.

## 3. Engineering stack

Use the documented stack:

- Frontend: React, Vite, TypeScript, React Router, TanStack Query, Tailwind CSS, shadcn/ui.
- Backend: Node.js, Fastify, TypeScript, REST, Zod, OpenAPI.
- Database: PostgreSQL, Drizzle ORM.
- Workspace: pnpm workspaces.
- Tests: Vitest and Playwright.
- Formatting/lint: Biome.
- Infrastructure: Docker, Docker Compose, GitHub Actions.
- Architecture: modular monolith with a separate worker process.

Do not add Redis, Kafka, Kubernetes, or other infrastructure to the MVP without a written decision explaining the demonstrated need.

## 4. Implementation discipline

- Work only inside the authorized repository.
- Make small, coherent changes.
- Prefer simple, explicit code over speculative abstractions.
- Keep TypeScript strict; avoid `any` unless justified and contained.
- Validate all external input with schemas.
- Keep business logic out of route handlers and UI components.
- Use decimal-safe arithmetic for money. Do not use binary floating-point for persisted monetary values or financial calculations.
- Store timestamps in UTC; render in the user's locale.
- Use ISO 4217 currency codes and ISO 3166 country codes.
- Keep secrets out of source control. Update `.env.example` when adding configuration.
- Add or update tests for behavior changes.
- Update docs when architecture, contracts, setup, or decisions change.
- Do not claim checks passed unless they were run and their results observed.

## 5. Data and external sources

Before integrating a source:

1. Identify its owner and official documentation.
2. Verify license, commercial-use permission, attribution, redistribution and caching rules.
3. Record retrieval date and source version.
4. Preserve raw input where legally permitted.
5. Keep provider-specific parsing inside an adapter.
6. Do not scrape websites that prohibit it or bypass access controls.
7. Do not treat a source's presence online as permission to use its data commercially.

If licensing is unclear, do not import or publish the data. Report the blocker and propose a compliant alternative.

## 6. Security and operations

- No secrets in logs, fixtures, screenshots, commits, or responses.
- Use parameterized database access through the data layer.
- Apply authorization to administrative routes.
- Apply rate limiting to public endpoints where appropriate.
- Avoid exposing raw import records or internal errors publicly.
- Do not run destructive migrations or delete data without explicit approval.
- Do not deploy, push, merge, or commit without explicit approval.
- Do not change external infrastructure without explicit approval.

## 7. Task execution protocol

For each task:

1. State the task goal and acceptance criteria briefly.
2. Inspect affected files.
3. Implement only the requested milestone/scope.
4. Run focused tests, then relevant full checks.
5. Inspect the final diff for accidental changes.
6. Report files changed, commands run, results, known limitations, and manual follow-up.

If blocked, ask one concise question and explain why it blocks progress. Otherwise make reasonable, documented decisions and proceed.

## 8. Milestone gate

Implement **M0 only** until the repository owner explicitly approves M1. Do not build future features “for convenience.” M0 is complete only when its acceptance criteria in `docs/development-plan.md` are verified.
