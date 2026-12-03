# LifeCost — Agent Documentation

**Product:** LifeCost  
**Tagline:** Know the cost before you move.  
**Document version:** 1.1  
**Status:** Baseline specification for implementation

LifeCost is a global cost-of-living intelligence platform. This repository documentation is the source of truth for product scope, architecture, data handling, design, and engineering workflow.

## Start here

1. Read `AGENTS.md`.
2. Read `docs/prd.md`.
3. Read `docs/development-plan.md`.
4. Read the relevant technical documents before implementing a module.
5. Start with **M0 Foundation only**. Do not jump to later milestones without approval.

## Document map

| Document                   | Purpose                                                    |
| -------------------------- | ---------------------------------------------------------- |
| `AGENTS.md`                | Instructions and guardrails for coding agents              |
| `docs/prd.md`              | Product requirements, users, scope, acceptance criteria    |
| `docs/architecture.md`     | System architecture and module boundaries                  |
| `docs/database-schema.md`  | Data model and persistence principles                      |
| `docs/api-contract.md`     | REST API conventions and planned endpoints                 |
| `docs/data-strategy.md`    | Data sources, licensing, ingestion, quality and provenance |
| `docs/design-system.md`    | Visual language, components and UX principles              |
| `docs/user-flows.md`       | Main user journeys                                         |
| `docs/development-plan.md` | Milestones, task boundaries and definition of done         |
| `docs/testing-strategy.md` | Testing levels and quality gates                           |
| `docs/security-privacy.md` | Security and privacy baseline                              |
| `docs/decisions/`          | Accepted architectural decisions                           |

## Important status note

This is a specification package, not a finished application. It does not contain verified production datasets, final migrations, API integrations, production credentials, or a deployed service. Agents must not claim those exist unless they are actually implemented and verified.

## Product north star

Help people answer:

> “If I move to this city and earn this income, what might my life cost, and how much could I realistically save?”

LifeCost must communicate uncertainty honestly. A polished interface must never make weak or missing data look authoritative.
