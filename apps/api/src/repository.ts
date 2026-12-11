import { getCurrency } from "./data/currencies.js";
import {
  type CityRecord,
  type CostCategoryRecord,
  type CountryRecord,
  cities,
  costCategories,
  countries,
  getCity,
  getCountry,
  type MeasurementDefinitionRecord,
  measurementDefinitions,
} from "./data/reference.js";
import {
  getSampleObservationsForCity,
  type SampleObservation,
  sampleFxRates,
} from "./data/sample.js";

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
  totals: {
    monthlyMinor: number;
    monthlyMajor: string;
    annualMinor: number;
    annualMajor: string;
  };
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
  base: {
    amountMinor: number | null;
    amountMajor: string | null;
    currencyCode: string;
  };
  target: {
    amountMinor: number | null;
    amountMajor: string | null;
    currencyCode: string;
  };
  /** target / base, only when both sides have a value and base > 0. */
  ratio: number | null;
  /** Percent difference of target vs base; positive means target is dearer. */
  percentDifference: number | null;
  /** How this row was made comparable — see `usdCents` below. */
  comparisonBasis: "same-currency" | "usd-normalized";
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
    /** USD-normalised basket sizes; populated only when currencies differ. */
    baseUsdMonthlyMinor: number | null;
    targetUsdMonthlyMinor: number | null;
    /** Relative difference of the sum of comparable categories only. */
    percentDifference: number | null;
    /** Which basis produced the numbers above — never a silent guess. */
    comparisonBasis: "same-currency" | "usd-normalized";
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
  datasetKind: "editorial-estimate",
  sourceName: "LifeCost editorial estimates v2",
  quality: "estimate",
  collectedAt: "2026-12-03T00:00:00.000Z",
  note: "Editorial estimates for one adult, calibrated against public references (government statistics, news, cost-of-living summaries) and FX rates dated 2026-12-03. Not observed prices, not a quote, and not financial advice.",
  isSample: true,
};

/**
 * Convert an observation in local minor units to USD cents using the
 * illustrative FX table. Returns null when the currency or rate is unknown so
 * callers report "not comparable" instead of a fabricated ratio.
 */
function usdCents(amountMinor: number, currencyCode: string): number | null {
  const currency = getCurrency(currencyCode);
  const fx = sampleFxRates[currencyCode];
  if (!currency || fx === undefined || fx <= 0) return null;
  const majorAmount = amountMinor / 10 ** currency.minorUnit;
  return Math.round((majorAmount / fx) * 100);
}

export interface LifeCostRepository {
  listCountries(query?: string): CountrySummary[];
  getCountryDetail(
    iso2: string,
  ): (CountryRecord & { cities: CitySummary[] }) | undefined;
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
    datasetKind: "editorial-estimate",
  };
}

function categoryCosts(
  _slug: string,
  currencyCode: string,
  observations: SampleObservation[],
): CategoryCost[] {
  const byCategory = new Map(observations.map((o) => [o.categoryCode, o]));
  return costCategories
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((category) => {
      const measurement = measurementDefinitions.find(
        (m) => m.categoryCode === category.code,
      );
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
      const filtered =
        query && query.trim().length > 0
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
          cityCount: cities.filter((city) => city.countryIso2 === c.iso2)
            .length,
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
        list = list.filter(
          (city) => city.countryIso2 === countryIso2.toUpperCase(),
        );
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
      return list.map(citySummary).sort((a, b) => a.name.localeCompare(b.name));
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
        categories: categoryCosts(
          record.slug,
          record.currencyCode,
          observations,
        ),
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

      // Comparison basis: same currency -> raw minor units. Different currency ->
      // both sides are converted through the illustrative FX table to USD cents so
      // the ratio means something. When a rate is missing the ratio stays null
      // rather than being invented.
      const sameCurrency =
        baseRecord.currencyCode === targetRecord.currencyCode;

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
          const baseCents = base
            ? usdCents(base.amountMinor, base.currencyCode)
            : null;
          const targetCents = target
            ? usdCents(target.amountMinor, target.currencyCode)
            : null;
          const ratio =
            base && target && base.amountMinor > 0
              ? sameCurrency
                ? target.amountMinor / base.amountMinor
                : baseCents !== null && targetCents !== null && baseCents > 0
                  ? targetCents / baseCents
                  : null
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
            comparisonBasis: sameCurrency ? "same-currency" : "usd-normalized",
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
      // Same-currency totals are summed directly. Cross-currency totals are summed
      // in USD cents through the illustrative FX table so the two baskets can be
      // compared honestly; the local-currency fields stay null so nobody mistakes
      // them for a real sum.
      const baseUsdComparable = sameCurrency
        ? null
        : comparable.reduce<number | null>((total, r) => {
            if (total === null || r.base.amountMinor === null) return null;
            const cents = usdCents(r.base.amountMinor, r.base.currencyCode);
            return cents === null ? null : total + cents;
          }, 0);
      const targetUsdComparable = sameCurrency
        ? null
        : comparable.reduce<number | null>((total, r) => {
            if (total === null || r.target.amountMinor === null) return null;
            const cents = usdCents(r.target.amountMinor, r.target.currencyCode);
            return cents === null ? null : total + cents;
          }, 0);
      const percentDifference = sameCurrency
        ? baseComparable > 0
          ? ((targetComparable - baseComparable) / baseComparable) * 100
          : null
        : baseUsdComparable !== null &&
            targetUsdComparable !== null &&
            baseUsdComparable > 0
          ? ((targetUsdComparable - baseUsdComparable) / baseUsdComparable) *
            100
          : null;

      return {
        base: citySummary(baseRecord),
        target: citySummary(targetRecord),
        rows,
        totals: {
          baseMonthlyMinor: sameCurrency ? baseComparable : null,
          targetMonthlyMinor: sameCurrency ? targetComparable : null,
          baseUsdMonthlyMinor: baseUsdComparable,
          targetUsdMonthlyMinor: targetUsdComparable,
          percentDifference,
          comparisonBasis: sameCurrency ? "same-currency" : "usd-normalized",
          comparableCategories: comparable.length,
          missingCategories: rows.length - comparable.length,
        },
        provenance: SAMPLE_PROVENANCE,
      };
    },
  };
}
