# Data Strategy and Governance

## 1. Strategy

Use **Dataset-First, API-Enhanced**:

1. Establish global geography and reference metadata.
2. Import legally usable datasets in bulk.
3. Enrich/update using official APIs or licensed feeds.
4. Fill selected gaps through reviewed admin entry where appropriate.
5. Normalize all accepted data into LifeCost's canonical model.
6. Publish with provenance and quality context.

Global coverage means global country master data and navigation from the beginning. It does not mean every city/category has complete observations.

## 2. Distinguish data types

Never conflate:

- Actual price observations.
- Consumer Price Index (CPI).
- Purchasing Power Parity (PPP) / Price Level Index (PLI).
- Household expenditure statistics.
- Foreign exchange (FX) rates.

They answer different questions and require distinct labels, units, metadata and interpretation.

## 3. Candidate sources — investigate, do not assume permission

Potential candidates include:

- Natural Earth: geographic boundaries and layers; verify version, terms and attribution.
- World Bank International Comparison Program: PPP/price-level statistical data; not itemized city retail prices.
- OECD Data Explorer / SDMX: macroeconomic and household expenditure statistics with geographic limitations.
- National statistical offices: official local prices and expenditure data; formats and licensing vary.
- Numbeo: potentially useful city-level observations; commercial use and redistribution may require a paid license or agreement.
- Expatistan-derived or other public datasets: verify original provenance, freshness, terms and redistribution rights.
- FX providers such as Frankfurter: verify endpoint availability, currency coverage, update frequency and terms before integration.

This list is research direction, not approval to ingest. A public URL does not imply commercial-use permission.

## 4. Source registry

For each source record:

- Publisher and dataset name.
- Official documentation and terms URL.
- License and commercial-use status.
- Attribution requirements.
- Redistribution/caching restrictions.
- Geographic and category coverage.
- Methodology and known limitations.
- Dataset version and publication date.
- Retrieval timestamp.
- Internal review status and reviewer.

If commercial rights are unclear, block publication and ask for review.

## 5. Ingestion pipeline

Stages:
`Discovered → Retrieved → Raw → Staging → Normalized → Validated → Quality Assessed → Reviewed → Published`

Each stage should be observable and restartable.

### Requirements

- Source adapters isolate provider-specific formats.
- Preserve raw source records when legally permitted.
- Keep raw and normalized data separate.
- Validate types, ranges, units, currencies, dates and geography mappings.
- Deduplicate using stable source identity and dataset version.
- Preserve rejected rows and reason where allowed.
- Make runs idempotent and safe to retry.
- A failing source must not stop unrelated source runs.
- Never overwrite observation history during updates.
- Publication should be an explicit, auditable step.

## 6. Normalization

Normalize:

- Country/city identities through explicit mappings.
- Category and measurement definitions.
- Currency codes.
- Units and periods.
- Observation and retrieval dates.
- Numeric precision.

Do not convert values unless the conversion is semantically valid and its method is retained. Preserve the original measurement.

## 7. Conflicting observations

If two sources report different values for the same city/category:

- Store both as separate observations.
- Preserve source and date.
- Do not silently average or select one.
- A published representative value may be derived only through a documented, versioned policy that explains source selection and aggregation.

## 8. Quality methodology

Assess at least:

- Source authority and provenance.
- Freshness relative to category-specific expectations.
- Observation methodology.
- Completeness.
- Consistency and plausibility.
- Sample size, if available.
- Unit and category mapping confidence.

Possible user-facing labels:

- High
- Moderate
- Limited
- Unrated

Define thresholds and explanations in code/documentation before using labels. A missing assessment should be Unrated, not High.

## 9. Freshness

Store separately:

- Observation date: when the price/statistic describes the world.
- Retrieval/import date: when LifeCost obtained it.
- Publication date: when it became available in the product.

Do not treat a recently downloaded old dataset as fresh observations.

## 10. Currency

- Keep local/source currency canonical.
- FX conversion is a display transformation with rate source and timestamp.
- PPP/PLI is a separate statistical concept.
- If a rate is unavailable or too stale under policy, disclose it or omit converted value.

## 11. Operational orchestration

A worker process owns ingestion and validation jobs. n8n may later trigger jobs, send alerts or orchestrate external notifications. Domain validation and normalization must remain in LifeCost code.

## 12. Legal and ethical constraints

- Do not bypass paywalls, authentication, rate limits or access controls.
- Do not scrape sources that disallow it.
- Respect attribution and license requirements.
- Do not redistribute restricted source data.
- Keep an audit trail of license decisions.
