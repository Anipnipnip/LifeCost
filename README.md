# LifeCost

**Know the cost before you move.**

LifeCost is a cost-of-living explorer for cities worldwide. Browse monthly living costs, compare two destinations side by side, and simulate how far your income goes before you relocate.

---

## Features

- **Explore** — Landmark gallery and region directory for 32 cities across 29 countries
- **Compare** — Put two cities side by side, category by category
- **Calculator** — Enter your salary and household size to see estimated remaining budget
- **City detail** — Full breakdown per category with photo slideshow, IDR-primary pricing
- **Accounts** — Register, verify email, save simulations, update salary

## Stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS, TanStack Query |
| Backend | Node.js, Fastify, TypeScript, Zod |
| Database | PostgreSQL, Drizzle ORM |
| Monorepo | pnpm workspaces |
| Tests | Vitest, Playwright |

## Getting started

```bash
# Install dependencies
pnpm install

# Start API (port 4000)
cd apps/api && pnpm dev

# Start web dev server (port 5173)
cd apps/web && pnpm dev
```

Copy `.env.example` to `.env` and fill in the required values before starting.

## Data

Figures are **editorial estimates** calibrated against public references (government statistics, news reporting, cost-of-living summaries). They are not observed market prices. Exchange rates use an ECB snapshot dated 2026-12-03.

---

> Built with React · Fastify · PostgreSQL · pnpm workspaces
