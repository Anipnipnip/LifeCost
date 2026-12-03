# 0004 — Accounts, email verification and password reset

Status: accepted (replaces the demo-grade sign-in from M6)

## Context

Visitors create an account with their name, nickname, email, home city and
country, and current monthly salary. The account must prove ownership of the
email, and a user who forgets the password must be able to recover it. No
phone number is collected.

## Decision

- **Sign-up never signs in.** `POST /auth/register` stores an unverified
  account and emails a link. `POST /auth/login` refuses unverified accounts
  (`EMAIL_NOT_VERIFIED`, only after the password is correct).
- **One-time links.** Verification (24 h) and password reset (1 h) use 32 random
  bytes. Only the SHA-256 hash is stored. A link works once, a newer link of the
  same kind replaces the older one, and the two kinds are not interchangeable.
- **No account enumeration.** Register, resend and forgot-password answer
  `202 { accepted: true }` whether or not the address is known. A registration
  for an existing verified address emails a notice instead of a link.
- **Reset signs everyone out.** The session token carries a `sessionVersion`;
  a password reset increments it, so existing sessions stop working.
- **Rate limits** (in memory, per process): sign-in 40/15 min per IP and
  10/15 min per email; register 10/h per IP; email-sending routes 8/h per IP and
  3/h per address; token routes 30/h per IP. A shared store is needed if the API
  ever runs as several instances.
- **Email delivery.** `nodemailer` over SMTP, configured with `SMTP_*`
  variables, so any provider that offers SMTP works. In development
  (`EMAIL_TRANSPORT=console`, the default without `SMTP_HOST`) emails are printed
  to the API log, and the API also returns the link as `devLink` so the flow can
  be tried without a mail server. `devLink` exists only when
  `NODE_ENV=development` and the console transport is active. The API refuses to
  start in production without SMTP and a `SESSION_SECRET` of 32+ characters.
- **Salary** is stored as integer minor units plus an ISO 4217 code (no binary
  floating point). The request carries a decimal string; the API checks it
  against the currency's minor unit. Supported currencies are those in
  `apps/api/src/data/currencies.ts`.
- **Country** is any ISO 3166-1 alpha-2 code (`packages/contracts`), not only
  the countries that have sample cost data.

## Consequences

- Accounts are still held in memory (lost on restart) until the PostgreSQL
  store lands. The service interface is the one a database store will implement.
- Name, city, country and salary are personal data. They are used only for the
  owner's own comparisons, never shown to others, and never logged. Account
  deletion and export remain to be built before production (M6 gate).
- Verification and reset links must be sent only by email. The web app removes
  the token from the address bar after reading it and sets
  `Referrer-Policy: no-referrer`.
- **Known limit:** while an address is unverified, a later registration for it
  replaces the pending details ("latest wins"). Someone could use this to
  pre-register an address they do not own; the account stays unusable until the
  real owner clicks a link, and the owner is told by the email they receive.
