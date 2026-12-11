import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// 1. Geography
export const countries = pgTable(
  "countries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    iso2: varchar("iso2", { length: 2 }).notNull().unique(),
    iso3: varchar("iso3", { length: 3 }),
    name: varchar("name", { length: 150 }).notNull(),
    region: varchar("region", { length: 100 }),
    subregion: varchar("subregion", { length: 100 }),
    capital: varchar("capital", { length: 150 }),
    defaultCurrencyCode: varchar("default_currency_code", { length: 3 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("countries_iso2_idx").on(table.iso2)],
);

export const regions = pgTable(
  "regions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    countryId: uuid("country_id")
      .notNull()
      .references(() => countries.id, { onDelete: "cascade" }),
    parentRegionId: uuid("parent_region_id"),
    externalCode: varchar("external_code", { length: 100 }),
    name: varchar("name", { length: 150 }).notNull(),
    adminLevel: integer("admin_level").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("regions_country_idx").on(table.countryId)],
);

export const cities = pgTable(
  "cities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    countryId: uuid("country_id")
      .notNull()
      .references(() => countries.id, { onDelete: "cascade" }),
    regionId: uuid("region_id").references(() => regions.id, {
      onDelete: "set null",
    }),
    name: varchar("name", { length: 150 }).notNull(),
    asciiName: varchar("ascii_name", { length: 150 }),
    latitude: numeric("latitude", { precision: 9, scale: 6 }),
    longitude: numeric("longitude", { precision: 9, scale: 6 }),
    timezone: varchar("timezone", { length: 100 }),
    status: varchar("status", { length: 50 }).notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("cities_country_idx").on(table.countryId),
    index("cities_name_idx").on(table.name),
  ],
);

// 2. Cost Taxonomy
export const costCategories = pgTable(
  "cost_categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parentId: uuid("parent_id"),
    code: varchar("code", { length: 50 }).notNull().unique(),
    name: varchar("name", { length: 150 }).notNull(),
    description: text("description"),
    active: boolean("active").notNull().default(true),
  },
  (table) => [uniqueIndex("cost_categories_code_idx").on(table.code)],
);

export const measurementDefinitions = pgTable(
  "measurement_definitions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => costCategories.id, { onDelete: "cascade" }),
    code: varchar("code", { length: 50 }).notNull().unique(),
    unitCode: varchar("unit_code", { length: 50 }).notNull(),
    periodCode: varchar("period_code", { length: 50 }).notNull(),
    description: text("description"),
    comparabilityNotes: text("comparability_notes"),
  },
  (table) => [uniqueIndex("measurement_definitions_code_idx").on(table.code)],
);

// 3. Sources and Licensing
export const dataSources = pgTable("data_sources", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 150 }).notNull(),
  publisher: varchar("publisher", { length: 150 }).notNull(),
  sourceType: varchar("source_type", { length: 50 }).notNull(),
  homepageUrl: text("homepage_url"),
  termsUrl: text("terms_url"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sourceLicenses = pgTable("source_licenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 150 }).notNull(),
  licenseUrl: text("license_url"),
  commercialUseAllowed: boolean("commercial_use_allowed")
    .notNull()
    .default(false),
  redistributionAllowed: boolean("redistribution_allowed")
    .notNull()
    .default(false),
  attributionRequired: boolean("attribution_required").notNull().default(true),
  restrictionsNotes: text("restrictions_notes"),
  reviewStatus: varchar("review_status", { length: 50 })
    .notNull()
    .default("pending"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sourceDatasets = pgTable(
  "source_datasets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    dataSourceId: uuid("data_source_id")
      .notNull()
      .references(() => dataSources.id, { onDelete: "cascade" }),
    datasetName: varchar("dataset_name", { length: 150 }).notNull(),
    datasetVersion: varchar("dataset_version", { length: 50 }).notNull(),
    retrievedAt: timestamp("retrieved_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    licenseId: uuid("license_id").references(() => sourceLicenses.id, {
      onDelete: "set null",
    }),
    methodologyNotes: text("methodology_notes"),
    coverageNotes: text("coverage_notes"),
  },
  (table) => [index("source_datasets_source_idx").on(table.dataSourceId)],
);

// 4. Ingestion & Staging
export const ingestionRuns = pgTable("ingestion_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  sourceDatasetId: uuid("source_dataset_id").references(
    () => sourceDatasets.id,
    {
      onDelete: "set null",
    },
  ),
  status: varchar("status", { length: 50 }).notNull().default("running"),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  recordsReceived: integer("records_received").notNull().default(0),
  recordsAccepted: integer("records_accepted").notNull().default(0),
  recordsRejected: integer("records_rejected").notNull().default(0),
  triggeredBy: varchar("triggered_by", { length: 100 }),
  summary: text("summary"),
});

export const rawImports = pgTable("raw_imports", {
  id: uuid("id").primaryKey().defaultRandom(),
  ingestionRunId: uuid("ingestion_run_id")
    .notNull()
    .references(() => ingestionRuns.id, { onDelete: "cascade" }),
  storageReference: text("storage_reference"),
  checksum: varchar("checksum", { length: 128 }).notNull(),
  contentType: varchar("content_type", { length: 100 }).notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  retentionPolicy: varchar("retention_policy", { length: 100 }),
});

export const stagingRecords = pgTable("staging_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  ingestionRunId: uuid("ingestion_run_id")
    .notNull()
    .references(() => ingestionRuns.id, { onDelete: "cascade" }),
  sourceRecordKey: varchar("source_record_key", { length: 200 }).notNull(),
  rawPayload: jsonb("raw_payload"),
  normalizedCandidate: jsonb("normalized_candidate"),
  validationStatus: varchar("validation_status", { length: 50 })
    .notNull()
    .default("pending"),
  rejectionReason: text("rejection_reason"),
  processedAt: timestamp("processed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// 5. Mappings
export const sourceCityMappings = pgTable("source_city_mappings", {
  id: uuid("id").primaryKey().defaultRandom(),
  dataSourceId: uuid("data_source_id")
    .notNull()
    .references(() => dataSources.id, { onDelete: "cascade" }),
  externalLocationId: varchar("external_location_id", {
    length: 150,
  }).notNull(),
  cityId: uuid("city_id")
    .notNull()
    .references(() => cities.id, { onDelete: "cascade" }),
  mappingStatus: varchar("mapping_status", { length: 50 })
    .notNull()
    .default("mapped"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
});

export const sourceCategoryMappings = pgTable("source_category_mappings", {
  id: uuid("id").primaryKey().defaultRandom(),
  dataSourceId: uuid("data_source_id")
    .notNull()
    .references(() => dataSources.id, { onDelete: "cascade" }),
  externalCategoryId: varchar("external_category_id", {
    length: 150,
  }).notNull(),
  costCategoryId: uuid("cost_category_id")
    .notNull()
    .references(() => costCategories.id, { onDelete: "cascade" }),
  measurementDefinitionId: uuid("measurement_definition_id").references(
    () => measurementDefinitions.id,
    { onDelete: "set null" },
  ),
  mappingStatus: varchar("mapping_status", { length: 50 })
    .notNull()
    .default("mapped"),
});

// 6. Price Observations
export const priceObservations = pgTable(
  "price_observations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cityId: uuid("city_id")
      .notNull()
      .references(() => cities.id, { onDelete: "cascade" }),
    costCategoryId: uuid("cost_category_id")
      .notNull()
      .references(() => costCategories.id, { onDelete: "cascade" }),
    measurementDefinitionId: uuid("measurement_definition_id").references(
      () => measurementDefinitions.id,
      { onDelete: "set null" },
    ),
    sourceDatasetId: uuid("source_dataset_id").references(
      () => sourceDatasets.id,
      {
        onDelete: "set null",
      },
    ),
    sourceRecordKey: varchar("source_record_key", { length: 200 }),
    value: numeric("value", { precision: 12, scale: 4 }).notNull(),
    minValue: numeric("min_value", { precision: 12, scale: 4 }),
    maxValue: numeric("max_value", { precision: 12, scale: 4 }),
    currencyCode: varchar("currency_code", { length: 3 }).notNull(),
    unitCode: varchar("unit_code", { length: 50 }).notNull(),
    periodCode: varchar("period_code", { length: 50 }).notNull(),
    observationDate: timestamp("observation_date", { withTimezone: true }),
    retrievedAt: timestamp("retrieved_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    methodology: text("methodology"),
    sampleSize: integer("sample_size"),
    qualityStatus: varchar("quality_status", { length: 50 })
      .notNull()
      .default("unrated"),
    publicationBatchId: uuid("publication_batch_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("price_observations_city_idx").on(table.cityId),
    index("price_observations_category_idx").on(table.costCategoryId),
  ],
);

// 7. Currency
export const currencies = pgTable("currencies", {
  code: varchar("code", { length: 3 }).primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  minorUnit: integer("minor_unit").notNull().default(2),
});

export const currencyRates = pgTable(
  "currency_rates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    baseCurrencyCode: varchar("base_currency_code", { length: 3 }).notNull(),
    quoteCurrencyCode: varchar("quote_currency_code", { length: 3 }).notNull(),
    rate: numeric("rate", { precision: 18, scale: 6 }).notNull(),
    sourceDatasetId: uuid("source_dataset_id").references(
      () => sourceDatasets.id,
      {
        onDelete: "set null",
      },
    ),
    rateTimestamp: timestamp("rate_timestamp", {
      withTimezone: true,
    }).notNull(),
    retrievedAt: timestamp("retrieved_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("currency_rates_pair_idx").on(
      table.baseCurrencyCode,
      table.quoteCurrencyCode,
    ),
  ],
);

// 8. Quality & Publication
export const dataQualityAssessments = pgTable("data_quality_assessments", {
  id: uuid("id").primaryKey().defaultRandom(),
  subjectType: varchar("subject_type", { length: 50 }).notNull(),
  subjectId: uuid("subject_id").notNull(),
  assessmentVersion: varchar("assessment_version", { length: 50 })
    .notNull()
    .default("1.0"),
  availability: varchar("availability", { length: 50 })
    .notNull()
    .default("available"),
  completenessScore: numeric("completeness_score", { precision: 5, scale: 2 }),
  freshnessStatus: varchar("freshness_status", { length: 50 })
    .notNull()
    .default("unrated"),
  sourceAuthorityStatus: varchar("source_authority_status", { length: 50 })
    .notNull()
    .default("unrated"),
  methodologyStatus: varchar("methodology_status", { length: 50 })
    .notNull()
    .default("unrated"),
  assessedAt: timestamp("assessed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  explanation: text("explanation"),
});

export const publicationBatches = pgTable("publication_batches", {
  id: uuid("id").primaryKey().defaultRandom(),
  ingestionRunId: uuid("ingestion_run_id").references(() => ingestionRuns.id, {
    onDelete: "set null",
  }),
  status: varchar("status", { length: 50 }).notNull().default("draft"),
  reviewedBy: varchar("reviewed_by", { length: 150 }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  notes: text("notes"),
});

export const coverageSnapshots = pgTable("coverage_snapshots", {
  id: uuid("id").primaryKey().defaultRandom(),
  locationScope: varchar("location_scope", { length: 100 }).notNull(),
  categoryScope: varchar("category_scope", { length: 100 }),
  availableObservationCount: integer("available_observation_count")
    .notNull()
    .default(0),
  completenessMetadata: jsonb("completeness_metadata"),
  calculatedAt: timestamp("calculated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  methodologyVersion: varchar("methodology_version", { length: 50 })
    .notNull()
    .default("1.0"),
});

// 9. Users & Saved Data
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const savedLocations = pgTable("saved_locations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  cityId: uuid("city_id")
    .notNull()
    .references(() => cities.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const savedSimulations = pgTable("saved_simulations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 150 }).notNull(),
  inputSnapshot: jsonb("input_snapshot").notNull(),
  resultSnapshot: jsonb("result_snapshot"),
  calculationVersion: varchar("calculation_version", { length: 50 })
    .notNull()
    .default("1.0"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
