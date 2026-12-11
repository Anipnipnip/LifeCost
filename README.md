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
| Monorepo | npm workspaces |
| Tests | Vitest, Playwright |

## Getting started

Requires Node.js 20.6+ and npm (no pnpm needed).

```bash
npm install

# API (port 4000) + web (port 5173) together
npm run dev

# API only
npm run server
```

Open http://localhost:5173. Optionally copy `.env.example` to `.env` to change ports or email settings. The app runs on the bundled sample dataset, so PostgreSQL is not required to start it.

## Data

Figures are **editorial estimates** calibrated against public references (government statistics, news reporting, cost-of-living summaries). They are not observed market prices. Exchange rates use an ECB snapshot dated 2026-12-03.

---

> Built with React · Fastify · PostgreSQL · npm workspaces
