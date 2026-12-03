import {
  cities,
  costCategories,
  countries,
  getCity,
  getCountry,
  measurementDefinitions,
  type CityRecord,
  type CostCategoryRecord,
  type CountryRecord,
  type MeasurementDefinitionRecord,
} from "./data/reference.js";
import {
  getSampleObservationsForCity,
  sampleObservations,
  type SampleObservation,
} from "./data/sample.js";
import { getCurrency } from "./data/currencies.js";

/**
 * Read model for the LifeCost API.
 *
 * This build serves a committed, clearly-labelled illustrative sample dataset so
 * every product surface can run without a database. The shapes here are
 * deliberately the same shapes a Postgres/Drizzle implementation will return, so
 * swapping `createSampleRepository()` for a DB-backed repository later does not
 * change any route or the web client.
 */

export interface CountrySummary extends CountryRecord {
  cityCount: number;
}

export interface CitySummary extends CityRecord {
  countryName: string;
  countryIso3: string;
  totalMonthlyMinor: number;
  totalMonthlyMajor: string;
  observationCount: number;
  datasetKind: string;
}

export interface CityDetail extends CitySummary {
  country: CountryRecord;
  categories: CategoryCost[];
  totals: { monthlyMinor: number; monthlyMajor: string; annualMinor: number; annualMajor: string };
  provenance: Provenance;
}

export interface CategoryCost {
  category: CostCategoryRecord;
  measurement: MeasurementDefinitionRecord;
  observation: SampleObservation | null;
  /** Null when there is no observation — missing is never shown as zero. */
  amountMinor: number | null;
  amountMajor: string | null;
  currencyCode: string;
}

export interface ComparisonRow {
  categoryCode: string;
  categoryName: string;
  measurementName: string;
  unit: string;
  base: { amountMinor: number | null; amountMajor: string | null; currencyCode: string };
  target: { amountMinor: number | null; amountMajor: string | null; currencyCode: string };
  /** target / base, only when both sides have a value and base > 0. */
  ratio: number | null;
  /** Percent difference of target vs base; positive means target is dearer. */
  percentDifference: number | null;
  /** True when either side lacks an observation. */
  missing: boolean;
}

export interface ComparisonResult {
  base: CitySummary;
  target: CitySummary;
  rows: ComparisonRow[];
  totals: {
    baseMonthlyMinor: number | null;
    targetMonthlyMinor: number | null;
    /** Relative difference of the sum of comparable categories only. */
    percentDifference: number | null;
    comparableCategories: number;
    missingCategories: number;
  };
  provenance: Provenance;
}

export interface Provenance {
  datasetKind: string;
  sourceName: string;
  quality: string;
  collectedAt: string;
  note: string;
  isSample: boolean;
}

export const SAMPLE_PROVENANCE: Provenance = {
  datasetKind: "synthetic-sample",
  sourceName: "LifeCost illustrative sample generator v1",
  quality: "illustrative",
  collectedAt: "2026-01-01T00:00:00.000Z",
  note: "Illustrative sample values for product demonstration. Not real market data, not a quote, and not financial advice.",
  isSample: true,
};

export interface LifeCostRepository {
  listCountries(query?: string): CountrySummary[];
  getCountryDetail(iso2: string): (CountryRecord & { cities: CitySummary[] }) | undefined;
  listCities(query?: string, countryIso2?: string): CitySummary[];
  getCityDetail(slug: string): CityDetail | undefined;
  listCategories(): CostCategoryRecord[];
  listMeasurements(): MeasurementDefinitionRecord[];
  compare(baseSlug: string, targetSlug: string): ComparisonResult | undefined;
  /** Every observation for a city, with provenance intact. */
  observationsForCity(slug: string): SampleObservation[];
}

function scaleFor(currencyCode: string): number {
  const currency = getCurrency(currencyCode);
  return 10 ** (currency?.minorUnit ?? 2);
}

function fromMinor(minor: number, currencyCode: string): string {
  const scale = scaleFor(currencyCode);
  const currency = getCurrency(currencyCode);
  return (minor / scale).toFixed(currency?.minorUnit ?? 2);
}

function sumMinor(observations: SampleObservation[]): number {
  return observations.reduce((total, o) => total + o.amountMinor, 0);
}

function citySummary(record: CityRecord): CitySummary {
  const observations = getSampleObservationsForCity(record.slug);
  const total = sumMinor(observations);
  const country = getCountry(record.countryIso2);
  return {
    ...record,
    countryName: country?.name ?? record.countryIso2,
    countryIso3: country?.iso3 ?? "",
    totalMonthlyMinor: total,
    totalMonthlyMajor: fromMinor(total, record.currencyCode),
    observationCount: observations.length,
    datasetKind: "synthetic-sample",
  };
}

function categoryCosts(slug: string, currencyCode: string, observations: SampleObservation[]): CategoryCost[] {
  const byCategory = new Map(observations.map((o) => [o.categoryCode, o]));
  return costCategories
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((category) => {
      const measurement = measurementDefinitions.find((m) => m.categoryCode === category.code);
      if (!measurement) {
        throw new Error(`No measurement for category ${category.code}`);
      }
      const observation = byCategory.get(category.code) ?? null;
      return {
        category,
        measurement,
        observation,
        amountMinor: observation ? observation.amountMinor : null,
        amountMajor: observation ? observation.amountMajor : null,
        currencyCode,
      };
    });
}

function matches(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.trim().toLowerCase());
}

export function createSampleRepository(): LifeCostRepository {
  return {
    listCountries(query) {
      const filtered = query && query.trim().length > 0
        ? countries.filter(
            (c) =>
              matches(c.name, query) ||
              matches(c.iso2, query) ||
              matches(c.iso3, query) ||
              matches(c.region, query),
          )
        : countries;
      return filtered
        .map((c) => ({
          ...c,
          cityCount: cities.filter((city) => city.countryIso2 === c.iso2).length,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },

    getCountryDetail(iso2) {
      const country = getCountry(iso2);
      if (!country) return undefined;
      const countryCities = cities
        .filter((city) => city.countryIso2 === country.iso2)
        .map(citySummary)
        .sort((a, b) => a.name.localeCompare(b.name));
      return { ...country, cities: countryCities };
    },

    listCities(query, countryIso2) {
      let list = cities;
      if (countryIso2) {
        list = list.filter((city) => city.countryIso2 === countryIso2.toUpperCase());
      }
      if (query && query.trim().length > 0) {
        list = list.filter((city) => {
          const country = getCountry(city.countryIso2);
          return (
            matches(city.name, query) ||
            matches(city.slug, query) ||
            (country ? matches(country.name, query) : false)
          );
        });
      }
      return list
        .map(citySummary)
        .sort((a, b) => a.name.localeCompare(b.name));
    },

    getCityDetail(slug) {
      const record = getCity(slug);
      if (!record) return undefined;
      const country = getCountry(record.countryIso2);
      if (!country) return undefined;
      const observations = getSampleObservationsForCity(record.slug);
      const summary = citySummary(record);
      const total = summary.totalMonthlyMinor;
      return {
        ...summary,
        country,
        categories: categoryCosts(record.slug, record.currencyCode, observations),
        totals: {
          monthlyMinor: total,
          monthlyMajor: fromMinor(total, record.currencyCode),
          annualMinor: total * 12,
          annualMajor: fromMinor(total * 12, record.currencyCode),
        },
        provenance: SAMPLE_PROVENANCE,
      };
    },

    listCategories() {
      return costCategories.slice().sort((a, b) => a.sortOrder - b.sortOrder);
    },

    listMeasurements() {
      return measurementDefinitions.slice();
    },

    observationsForCity(slug) {
      return getSampleObservationsForCity(slug);
    },

    compare(baseSlug, targetSlug) {
      const baseRecord = getCity(baseSlug);
      const targetRecord = getCity(targetSlug);
      if (!baseRecord || !targetRecord) return undefined;

      const baseObs = getSampleObservationsForCity(baseRecord.slug);
      const targetObs = getSampleObservationsForCity(targetRecord.slug);
      const baseBy = new Map(baseObs.map((o) => [o.categoryCode, o]));
      const targetBy = new Map(targetObs.map((o) => [o.categoryCode, o]));

      const rows: ComparisonRow[] = costCategories
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((category) => {
          const measurement = measurementDefinitions.find(
            (m) => m.categoryCode === category.code,
          );
          if (!measurement) {
            throw new Error(`No measurement for ${category.code}`);
          }
          const base = baseBy.get(category.code) ?? null;
          const target = targetBy.get(category.code) ?? null;
          const bothPresent = Boolean(base && target);
          const ratio =
            bothPresent && base!.amountMinor > 0
              ? target!.amountMinor / base!.amountMinor
              : null;
          return {
            categoryCode: category.code,
            categoryName: category.name,
            measurementName: measurement.name,
            unit: measurement.unit,
            base: {
              amountMinor: base ? base.amountMinor : null,
              amountMajor: base ? base.amountMajor : null,
              currencyCode: baseRecord.currencyCode,
            },
            target: {
              amountMinor: target ? target.amountMinor : null,
              amountMajor: target ? target.amountMajor : null,
              currencyCode: targetRecord.currencyCode,
            },
            ratio,
            percentDifference: ratio === null ? null : (ratio - 1) * 100,
            missing: !bothPresent,
          };
        });

      const comparable = rows.filter((r) => !r.missing);
      const baseComparable = comparable.reduce(
        (total, r) => total + (r.base.amountMinor ?? 0),
        0,
      );
      const targetComparable = comparable.reduce(
        (total, r) => total + (r.target.amountMinor ?? 0),
        0,
      );
      // Cross-currency totals are not comparable without an explicit FX rate, so
      // the sum is only reported when both cities use the same currency.
      const sameCurrency = baseRecord.currencyCode === targetRecord.currencyCode;
      const percentDifference =
        sameCurrency && baseComparable > 0
          ? ((targetComparable - baseComparable) / baseComparable) * 100
          : null;

      return {
        base: citySummary(baseRecord),
        target: citySummary(targetRecord),
        rows,
        totals: {
          baseMonthlyMinor: sameCurrency ? baseComparable : null,
          targetMonthlyMinor: sameCurrency ? targetComparable : null,
          percentDifference,
          comparableCategories: comparable.length,
          missingCategories: rows.length - comparable.length,
        },
        provenance: SAMPLE_PROVENANCE,
      };
    },
  };
}
