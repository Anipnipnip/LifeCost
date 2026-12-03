# User Flows

## Flow 1 — Explore a destination

1. User opens LifeCost.
2. User searches a country or uses the world map.
3. User opens country details.
4. User reviews country-level context and coverage.
5. User selects an available city.
6. User reviews city cost categories, sources and observation dates.

Expected behavior:

- Country discovery works even if city price data is unavailable.
- Coverage status is visible before users interpret cost values.
- Search results distinguish country and city.

## Flow 2 — Compare cities

1. User opens Compare.
2. User selects two or more cities.
3. System loads compatible observations.
4. System aligns comparable categories and units.
5. System displays unavailable/incompatible categories explicitly.
6. User optionally switches display currency.
7. System explains FX rate source and timestamp.

Do not show a misleading total if required categories are missing or incompatible.

## Flow 3 — Estimate monthly living costs

1. User chooses a city.
2. User enters household size.
3. User chooses or enters housing assumptions.
4. User adjusts lifestyle and transport assumptions.
5. System calculates only from available observations and explicit assumptions.
6. System shows category breakdown, total, local currency and optional IDR conversion.
7. System explains missing categories and uncertainty.

## Flow 4 — Salary and savings scenario

1. User selects a city.
2. User enters salary, currency, pay frequency and gross/net status.
3. If net income is supplied, system compares it with estimated expenses.
4. If gross income is supplied but reliable tax calculation is unavailable, system requests net income or an explicit deduction assumption.
5. System shows conditional remaining balance and annualized scenario.
6. System presents assumptions and calculation version.

## Flow 5 — Save a scenario (later)

1. User attempts to save a location or simulation.
2. If anonymous, show a clear sign-in requirement without blocking exploration.
3. Authenticated user saves a named item.
4. User can revisit and delete it.

## Cross-flow states

Every data-driven screen must handle:

- Loading.
- No observations available.
- Partial observations.
- Stale observations.
- Conflicting observations.
- Source unavailable.
- API/network error.
- Invalid user input.

Do not turn an empty state into fabricated sample data.
