# API Contract — Planned v1

Base path: `/api/v1`

All routes listed here are planned. Implement only endpoints required by the active milestone. Do not expose unimplemented routes as fake success responses.

## 1. Conventions

- REST/JSON.
- Validate requests with Zod.
- Generate/maintain OpenAPI documentation.
- Use ISO 8601 UTC timestamps.
- Use ISO 3166 country codes and ISO 4217 currency codes.
- Use pagination for collections.
- Return `null`/unavailable states for missing data; never use zero as a missing sentinel.
- Use decimal-safe strings or documented decimal serialization for money/rates.
- Include request/correlation ID in errors where practical.

## 2. Response shape

Success example:

```json
{
  "data": {},
  "meta": {
    "requestId": "..."
  }
}
```

Paginated example:

```json
{
  "data": [],
  "meta": {
    "requestId": "...",
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 0
    }
  }
}
```

Error example:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [],
    "requestId": "..."
  }
}
```

Do not leak stack traces or internal provider payloads in production responses.

## 3. Health

- `GET /health` may be used for process/container health.
- `GET /api/v1/health` returns API health and dependency status appropriate to the environment.

A health endpoint must not expose secrets or sensitive infrastructure details.

## 4. Geography

- `GET /countries`
- `GET /countries/:code`
- `GET /countries/:code/cities`
- `GET /regions/:id`
- `GET /cities/:id`
- `GET /cities/search?q=...`

## 5. Explorer and coverage

- `GET /explorer/coverage`
- `GET /explorer/map`

Map responses should return only fields needed for rendering and coverage communication. Avoid sending unnecessary full datasets to the browser.

## 6. Costs and provenance

- `GET /cities/:cityId/costs`
- `GET /cities/:cityId/sources`
- `GET /sources`
- `GET /sources/:sourceId`

Cost response items should include, where available:

- category and measurement definition
- value or range
- currency
- unit and period
- observation date
- source identity
- quality/freshness context
- comparability metadata

## 7. Currency

- `GET /currency/rates`
- `POST /currency/convert`

Conversion responses must identify the rate source and timestamp. PPP must not be returned from an FX endpoint.

## 8. Comparison and calculation

- `POST /comparison/cities`
- `POST /calculator/estimate`
- `POST /simulation/salary`
- `GET /cities/:cityId/trends` (only after comparable time-series data exists)

The API must return assumptions and unavailable categories alongside estimates. Store calculation version in saved scenarios when that feature is implemented.

## 9. Authentication and saved data (later)

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `GET /auth/me`
- `GET /saved/locations`
- `POST /saved/locations`
- `DELETE /saved/locations/:id`
- `GET /saved/simulations`
- `POST /saved/simulations`
- `DELETE /saved/simulations/:id`

Browsing and basic comparison should remain anonymous.

## 10. Admin (protected, later)

Admin endpoints must be separately authorized and must never be exposed as public operations. Define exact routes and permissions when the admin milestone is planned.

## 11. Compatibility rules

A comparison is valid only if category, unit, period, and interpretation are compatible or a documented conversion exists. The API must explain incompatibility instead of returning misleading totals.
