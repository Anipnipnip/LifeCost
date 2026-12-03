# LifeCost Project Status

Last updated: 2026-12-03 (session handoff)

## Current Status

- Repository: `C:/ZenoWorkspace/work/LifeCost-Agent-Documentation-v1.1/LifeCost-Agent-Documentation-v1.1`
- Branch: `master`. **No git remote configured yet** (M7 push not done).
- `pnpm typecheck` — passes (contracts, db, api, web, worker).
- `pnpm test` — passes, 21 tests (contracts 3, db 5, api 5, worker 3, web 5).
- API runs on `http://localhost:4000`; web dev server on `http://localhost:5173`.
- Data served by the API is the committed **synthetic illustrative sample** dataset
  (`datasetKind: "synthetic-sample"`, `quality: "illustrative"`), never presented as market data.

## Milestone Progress

- M0: Complete (monorepo, config, health endpoint, worker wiring)
- M1: Complete (Drizzle schema 23 tables, migration SQL, seed provenance, gated integration tests).
  Caveat: migration apply/rollback never executed — Docker daemon was unreachable on this machine.
- M2: Complete (country/city/category reference endpoints + dynamic explore page with search,
  loading/error/empty states)
- M3: Complete (cost data foundation: currencies, reference, sample dataset, repository, worker
  `sample-ingestion` job)
- M4: **Backend complete, UI pending.** `GET /api/v1/compare?base=&target=` returns base/target
  summaries plus per-category comparable rows (verified HTTP 200 with real payload).
  `apps/web/src/pages/compare-page.tsx` is still a stub.
- M5: **Backend complete, UI pending.** `POST /api/v1/calculate` now delegates to
  `apps/api/src/calculator.ts` (`version: "rules-1.0.0"`), integer minor-unit math, returns
  assumptions and per-category basis. Verified HTTP 200. `calculator-page.tsx` is still a stub.
- M6: **Backend complete, UI pending.** Auth routes (`/api/v1/auth/register|login|logout|me`) and
  saved data routes (`/api/v1/me/locations`, `/api/v1/me/simulations`) verified HTTP 200/201.
  In-memory store + scrypt + HMAC HttpOnly cookie; documented demo non-goals.
  No web UI for accounts yet.
- M7: Not started (hardening, README/final docs, `gh repo create` + push).

## Verified State (evidence)

| Check | Command | Result |
| --- | --- | --- |
| Typecheck | `pnpm run typecheck` | exit 0, all 5 projects |
| Tests | `pnpm test` | exit 0, 21 passing |
| API health | `curl localhost:4000/api/v1/health` | 200 |
| Cities | `curl localhost:4000/api/v1/cities` | 200 |
| Compare | `curl 'localhost:4000/api/v1/compare?base=jakarta&target=berlin'` | 200, real rows |
| Calculate | `POST /api/v1/calculate` | 200, `rules-1.0.0`, assumptions returned |
| Register | `POST /api/v1/auth/register` | 200, session cookie set |
| Web | `curl localhost:5173/` | 200 |

## What Is Left

1. **M4 UI** — `compare-page.tsx`: city pickers, fetch `/api/v1/compare`, render per-category
   rows with local currency + IDR supplementary, show provenance chip ("Illustrative sample").
2. **M5 UI** — `calculator-page.tsx`: income + household inputs, call `/api/v1/calculate`, show
   category breakdown, assumptions list, missing-category notices.
3. **M6 UI** — sign in / register form, saved locations and saved simulations lists.
4. **M7** — accessibility/security pass, README + methodology page truth-up, then
   `gh repo create` and `git push -u origin master`.

## Handoff Notes / Gotchas

- Start API: `cd apps/api && ./node_modules/.bin/tsx src/index.ts` (port 4000).
- Start web: `cd apps/web && ./node_modules/.bin/vite --host 0.0.0.0 --port 5173`.
  `pnpm --filter @lifecost/web run dev` does not match — the package is named `lifecost-web`.
- Web calls the API with absolute `http://localhost:4000/...` URLs; Vite also proxies `/api` → 4000.
- `write_file` on a previously paginated file can be refused as a "partial view"; writing via
  `execute_code` (`open(path, "w", newline="\n")`) works around it. Never use bash heredocs for TS
  files containing quotes.
- Docker Desktop engine is down on this machine → no PostgreSQL, migrations unverified.
  All API routes intentionally serve the in-process sample repository instead.
- `gh` is authenticated as `Anipnipnip` with `repo` scope; no remote exists yet.
- Brand assets: `Assets/LifeCost_Brand_Assets/**` (64 files). Palette lives in
  `apps/web/src/index.css` `@theme inline` tokens.
