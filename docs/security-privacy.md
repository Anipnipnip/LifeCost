# Security and Privacy Baseline

## 1. General

Apply least privilege and collect only data needed for product functionality. Anonymous browsing is the default for public exploration.

## 2. Secrets and configuration

- Store secrets in environment variables or a suitable secret manager.
- Commit only `.env.example` with placeholders.
- Never print secrets in logs.
- Rotate exposed credentials.
- Validate required configuration at startup.

## 3. API security

- Validate all inputs.
- Use parameterized queries through Drizzle.
- Apply request size limits and rate limits where appropriate.
- Use secure CORS configuration.
- Avoid exposing internal errors and stack traces.
- Add authentication and authorization only when the relevant milestone is reached.
- Admin operations must require explicit authorization.

## 4. Authentication (later milestone)

Choose an implementation after evaluating:

- Session security.
- Secure cookie support.
- CSRF protections where applicable.
- Password storage if self-managed.
- Email verification and recovery.
- Rate limiting.
- Account deletion.
- Operational complexity.

Do not invent an auth architecture during M0.

## 5. User data

- Saved scenarios may contain personal financial assumptions.
- Keep user-owned records isolated by authenticated user ID.
- Do not expose saved data through public endpoints.
- Provide deletion behavior when saved data is implemented.
- Avoid logging salary inputs or other user-specific financial values unnecessarily.

## 6. Data source security and compliance

- Respect provider terms and licenses.
- Do not bypass access controls.
- Protect admin ingestion endpoints.
- Validate uploaded file type, size and content.
- Treat imported source content as untrusted input.
- Do not execute code embedded in source files.

## 7. Operational safety

- No production deployment or infrastructure mutation without owner approval.
- No destructive database action without explicit approval.
- Backups and restore procedures are required before production.
