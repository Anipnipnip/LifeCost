CREATE TABLE "cities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_id" uuid NOT NULL,
	"region_id" uuid,
	"name" varchar(150) NOT NULL,
	"ascii_name" varchar(150),
	"latitude" numeric(9, 6),
	"longitude" numeric(9, 6),
	"timezone" varchar(100),
	"status" varchar(50) DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cost_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_id" uuid,
	"code" varchar(50) NOT NULL,
	"name" varchar(150) NOT NULL,
	"description" text,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "cost_categories_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "countries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"iso2" varchar(2) NOT NULL,
	"iso3" varchar(3),
	"name" varchar(150) NOT NULL,
	"region" varchar(100),
	"subregion" varchar(100),
	"capital" varchar(150),
	"default_currency_code" varchar(3),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "countries_iso2_unique" UNIQUE("iso2")
);
--> statement-breakpoint
CREATE TABLE "coverage_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_scope" varchar(100) NOT NULL,
	"category_scope" varchar(100),
	"available_observation_count" integer DEFAULT 0 NOT NULL,
	"completeness_metadata" jsonb,
	"calculated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"methodology_version" varchar(50) DEFAULT '1.0' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "currencies" (
	"code" varchar(3) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"minor_unit" integer DEFAULT 2 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "currency_rates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"base_currency_code" varchar(3) NOT NULL,
	"quote_currency_code" varchar(3) NOT NULL,
	"rate" numeric(18, 6) NOT NULL,
	"source_dataset_id" uuid,
	"rate_timestamp" timestamp with time zone NOT NULL,
	"retrieved_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "data_quality_assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_type" varchar(50) NOT NULL,
	"subject_id" uuid NOT NULL,
	"assessment_version" varchar(50) DEFAULT '1.0' NOT NULL,
	"availability" varchar(50) DEFAULT 'available' NOT NULL,
	"completeness_score" numeric(5, 2),
	"freshness_status" varchar(50) DEFAULT 'unrated' NOT NULL,
	"source_authority_status" varchar(50) DEFAULT 'unrated' NOT NULL,
	"methodology_status" varchar(50) DEFAULT 'unrated' NOT NULL,
	"assessed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"explanation" text
);
--> statement-breakpoint
CREATE TABLE "data_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"publisher" varchar(150) NOT NULL,
	"source_type" varchar(50) NOT NULL,
	"homepage_url" text,
	"terms_url" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingestion_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_dataset_id" uuid,
	"status" varchar(50) DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"records_received" integer DEFAULT 0 NOT NULL,
	"records_accepted" integer DEFAULT 0 NOT NULL,
	"records_rejected" integer DEFAULT 0 NOT NULL,
	"triggered_by" varchar(100),
	"summary" text
);
--> statement-breakpoint
CREATE TABLE "measurement_definitions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"code" varchar(50) NOT NULL,
	"unit_code" varchar(50) NOT NULL,
	"period_code" varchar(50) NOT NULL,
	"description" text,
	"comparability_notes" text,
	CONSTRAINT "measurement_definitions_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "price_observations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_id" uuid NOT NULL,
	"cost_category_id" uuid NOT NULL,
	"measurement_definition_id" uuid,
	"source_dataset_id" uuid,
	"source_record_key" varchar(200),
	"value" numeric(12, 4) NOT NULL,
	"min_value" numeric(12, 4),
	"max_value" numeric(12, 4),
	"currency_code" varchar(3) NOT NULL,
	"unit_code" varchar(50) NOT NULL,
	"period_code" varchar(50) NOT NULL,
	"observation_date" timestamp with time zone,
	"retrieved_at" timestamp with time zone DEFAULT now() NOT NULL,
	"methodology" text,
	"sample_size" integer,
	"quality_status" varchar(50) DEFAULT 'unrated' NOT NULL,
	"publication_batch_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "publication_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ingestion_run_id" uuid,
	"status" varchar(50) DEFAULT 'draft' NOT NULL,
	"reviewed_by" varchar(150),
	"published_at" timestamp with time zone,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "raw_imports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ingestion_run_id" uuid NOT NULL,
	"storage_reference" text,
	"checksum" varchar(128) NOT NULL,
	"content_type" varchar(100) NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"retention_policy" varchar(100)
);
--> statement-breakpoint
CREATE TABLE "regions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_id" uuid NOT NULL,
	"parent_region_id" uuid,
	"external_code" varchar(100),
	"name" varchar(150) NOT NULL,
	"admin_level" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"city_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_simulations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(150) NOT NULL,
	"input_snapshot" jsonb NOT NULL,
	"result_snapshot" jsonb,
	"calculation_version" varchar(50) DEFAULT '1.0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "source_category_mappings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"data_source_id" uuid NOT NULL,
	"external_category_id" varchar(150) NOT NULL,
	"cost_category_id" uuid NOT NULL,
	"measurement_definition_id" uuid,
	"mapping_status" varchar(50) DEFAULT 'mapped' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "source_city_mappings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"data_source_id" uuid NOT NULL,
	"external_location_id" varchar(150) NOT NULL,
	"city_id" uuid NOT NULL,
	"mapping_status" varchar(50) DEFAULT 'mapped' NOT NULL,
	"reviewed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "source_datasets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"data_source_id" uuid NOT NULL,
	"dataset_name" varchar(150) NOT NULL,
	"dataset_version" varchar(50) NOT NULL,
	"retrieved_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"license_id" uuid,
	"methodology_notes" text,
	"coverage_notes" text
);
--> statement-breakpoint
CREATE TABLE "source_licenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"license_url" text,
	"commercial_use_allowed" boolean DEFAULT false NOT NULL,
	"redistribution_allowed" boolean DEFAULT false NOT NULL,
	"attribution_required" boolean DEFAULT true NOT NULL,
	"restrictions_notes" text,
	"review_status" varchar(50) DEFAULT 'pending' NOT NULL,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staging_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ingestion_run_id" uuid NOT NULL,
	"source_record_key" varchar(200) NOT NULL,
	"raw_payload" jsonb,
	"normalized_candidate" jsonb,
	"validation_status" varchar(50) DEFAULT 'pending' NOT NULL,
	"rejection_reason" text,
	"processed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "cities" ADD CONSTRAINT "cities_country_id_countries_id_fk" FOREIGN KEY ("country_id") REFERENCES "public"."countries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cities" ADD CONSTRAINT "cities_region_id_regions_id_fk" FOREIGN KEY ("region_id") REFERENCES "public"."regions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "currency_rates" ADD CONSTRAINT "currency_rates_source_dataset_id_source_datasets_id_fk" FOREIGN KEY ("source_dataset_id") REFERENCES "public"."source_datasets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingestion_runs" ADD CONSTRAINT "ingestion_runs_source_dataset_id_source_datasets_id_fk" FOREIGN KEY ("source_dataset_id") REFERENCES "public"."source_datasets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "measurement_definitions" ADD CONSTRAINT "measurement_definitions_category_id_cost_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."cost_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_observations" ADD CONSTRAINT "price_observations_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_observations" ADD CONSTRAINT "price_observations_cost_category_id_cost_categories_id_fk" FOREIGN KEY ("cost_category_id") REFERENCES "public"."cost_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_observations" ADD CONSTRAINT "price_observations_measurement_definition_id_measurement_definitions_id_fk" FOREIGN KEY ("measurement_definition_id") REFERENCES "public"."measurement_definitions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_observations" ADD CONSTRAINT "price_observations_source_dataset_id_source_datasets_id_fk" FOREIGN KEY ("source_dataset_id") REFERENCES "public"."source_datasets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publication_batches" ADD CONSTRAINT "publication_batches_ingestion_run_id_ingestion_runs_id_fk" FOREIGN KEY ("ingestion_run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raw_imports" ADD CONSTRAINT "raw_imports_ingestion_run_id_ingestion_runs_id_fk" FOREIGN KEY ("ingestion_run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "regions" ADD CONSTRAINT "regions_country_id_countries_id_fk" FOREIGN KEY ("country_id") REFERENCES "public"."countries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_locations" ADD CONSTRAINT "saved_locations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_locations" ADD CONSTRAINT "saved_locations_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_simulations" ADD CONSTRAINT "saved_simulations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_category_mappings" ADD CONSTRAINT "source_category_mappings_data_source_id_data_sources_id_fk" FOREIGN KEY ("data_source_id") REFERENCES "public"."data_sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_category_mappings" ADD CONSTRAINT "source_category_mappings_cost_category_id_cost_categories_id_fk" FOREIGN KEY ("cost_category_id") REFERENCES "public"."cost_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_category_mappings" ADD CONSTRAINT "source_category_mappings_measurement_definition_id_measurement_definitions_id_fk" FOREIGN KEY ("measurement_definition_id") REFERENCES "public"."measurement_definitions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_city_mappings" ADD CONSTRAINT "source_city_mappings_data_source_id_data_sources_id_fk" FOREIGN KEY ("data_source_id") REFERENCES "public"."data_sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_city_mappings" ADD CONSTRAINT "source_city_mappings_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_datasets" ADD CONSTRAINT "source_datasets_data_source_id_data_sources_id_fk" FOREIGN KEY ("data_source_id") REFERENCES "public"."data_sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_datasets" ADD CONSTRAINT "source_datasets_license_id_source_licenses_id_fk" FOREIGN KEY ("license_id") REFERENCES "public"."source_licenses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staging_records" ADD CONSTRAINT "staging_records_ingestion_run_id_ingestion_runs_id_fk" FOREIGN KEY ("ingestion_run_id") REFERENCES "public"."ingestion_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cities_country_idx" ON "cities" USING btree ("country_id");--> statement-breakpoint
CREATE INDEX "cities_name_idx" ON "cities" USING btree ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "cost_categories_code_idx" ON "cost_categories" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "countries_iso2_idx" ON "countries" USING btree ("iso2");--> statement-breakpoint
CREATE INDEX "currency_rates_pair_idx" ON "currency_rates" USING btree ("base_currency_code","quote_currency_code");--> statement-breakpoint
CREATE UNIQUE INDEX "measurement_definitions_code_idx" ON "measurement_definitions" USING btree ("code");--> statement-breakpoint
CREATE INDEX "price_observations_city_idx" ON "price_observations" USING btree ("city_id");--> statement-breakpoint
CREATE INDEX "price_observations_category_idx" ON "price_observations" USING btree ("cost_category_id");--> statement-breakpoint
CREATE INDEX "regions_country_idx" ON "regions" USING btree ("country_id");--> statement-breakpoint
CREATE INDEX "source_datasets_source_idx" ON "source_datasets" USING btree ("data_source_id");