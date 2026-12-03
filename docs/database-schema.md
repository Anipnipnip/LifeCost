# Database Schema — Domain Proposal

This is a logical proposal, not a substitute for reviewed Drizzle migrations. Refine column types, constraints and indexes during implementation. Do not create all tables during M0.

## 1. Geography

### countries

- id (UUID or stable internal key)
- iso2 (unique, ISO 3166-1 alpha-2)
- iso3 (unique, nullable where appropriate)
- name
- region/subregion
- capital (nullable)
- default_currency_code (nullable)
- created_at, updated_at

### regions

- id
- country_id
- parent_region_id (nullable)
- external_code (nullable)
- name
- admin_level
- geometry reference or geometry storage decision

### cities

- id
- country_id
- region_id (nullable)
- name
- ascii_name/search aliases as needed
- latitude, longitude (nullable)
- timezone (nullable)
- status

Use explicit external mapping tables for provider-specific identifiers. Do not assume city names are globally unique.

## 2. Cost taxonomy

### cost_categories

- id
- parent_id (nullable)
- code (stable unique key)
- name
- description
- active

### measurement_definitions

- id
- category_id
- code
- unit_code
- period_code
- description
- comparability notes

A category may have multiple measurement definitions. Rent per month and meal per serving are not interchangeable.

## 3. Sources and licensing

### data_sources

- id
- name
- publisher
- source_type
- homepage/documentation URL
- terms URL
- active

### source_datasets

- id
- data_source_id
- dataset_name
- dataset_version
- retrieved_at
- published_at (nullable)
- license_id
- methodology notes
- coverage notes

### source_licenses

- id
- name
- license URL/text reference
- commercial_use_allowed
- redistribution_allowed
- attribution_required
- restrictions/notes
- review_status
- reviewed_at

Do not mark a license approved based only on an agent's guess.

## 4. Ingestion and staging

### ingestion_runs

- id
- source_dataset_id
- status
- started_at
- finished_at
- records_received
- records_accepted
- records_rejected
- triggered_by
- summary

### raw_imports

- id
- ingestion_run_id
- storage_reference or raw payload metadata
- checksum
- content_type
- received_at
- retention_policy

### staging_records

- id
- ingestion_run_id
- source_record_key
- raw_payload/reference
- normalized_candidate
- validation_status
- rejection_reason
- processed_at

Raw payload retention must respect source license and privacy constraints.

## 5. Mapping

### source_city_mappings

- id
- data_source_id
- external_location_id
- city_id
- mapping_status
- reviewed_at

### source_category_mappings

- id
- data_source_id
- external_category_id
- cost_category_id
- measurement_definition_id
- mapping_status

## 6. Price observations

### price_observations

- id
- city_id
- cost_category_id
- measurement_definition_id
- source_dataset_id
- source_record_key
- value or min_value/max_value (decimal-safe)
- currency_code
- unit_code
- period_code
- observation_date (nullable if unknown)
- retrieved_at
- methodology (nullable)
- sample_size (nullable)
- quality_status
- publication_batch_id
- created_at

Rules:

- Preserve multiple sources as separate observations.
- Preserve original value, currency and unit.
- Do not silently average conflicting records.
- Use uniqueness/idempotency keys appropriate to source record identity and dataset version.
- Avoid storing derived IDR values as the canonical observation.

## 7. Currency

### currencies

- code (ISO 4217)
- name
- minor_unit (where applicable)

### currency_rates

- id
- base_currency_code
- quote_currency_code
- rate (decimal-safe)
- provider/source_dataset_id
- rate_timestamp
- retrieved_at

FX rates are not PPP rates. Keep PPP/PLI in a separate statistical dataset/domain.

## 8. Quality and publication

### data_quality_assessments

- id
- subject_type
- subject_id
- assessment_version
- availability
- completeness_score (nullable)
- freshness_status
- source_authority_status
- methodology_status
- assessed_at
- explanation

### publication_batches

- id
- ingestion_run_id (nullable)
- status
- reviewed_by (nullable)
- published_at (nullable)
- notes

### coverage_snapshots

- id
- location scope
- category scope (nullable)
- available_observation_count
- completeness metadata
- calculated_at
- methodology_version

## 9. Users and saved data (later milestone)

### users

- id
- email/identity fields required by chosen auth provider
- created_at
- updated_at

### saved_locations

- id
- user_id
- city_id
- created_at

### saved_simulations

- id
- user_id
- name
- input_snapshot
- result_snapshot or reproducible calculation reference
- calculation_version
- created_at
- updated_at

## 10. General conventions

- Use foreign keys and appropriate indexes.
- Use `NUMERIC`/decimal-safe handling for monetary values and rates.
- Use UTC `timestamptz` for timestamps.
- Use nullable values for genuinely unknown information.
- Prefer explicit status enums or constrained values.
- Record migration history.
- Avoid premature denormalization.
