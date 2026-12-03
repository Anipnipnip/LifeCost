import { cities, costCategories, measurementDefinitions } from "./reference.js";
import { getCurrency } from "./currencies.js";

/**
 * ILLUSTRATIVE SAMPLE COST DATASET — NOT REAL MARKET PRICES.
 *
 * This dataset exists so the product surfaces (explorer, comparison, calculator)
 * can be developed and demonstrated end to end before a licensed, reviewed data
 * source is connected. Every figure produced here is tagged:
 *
 *   datasetKind: "synthetic-sample"
 *   source:      "LifeCost illustrative sample generator v1"
 *   quality:     "illustrative"
 *
 * The UI renders these tags on every surface that shows a cost figure, and the
 * data is never presented as observed market data. This keeps the build honest:
 * missing real data is never silently replaced by invented figures that pretend
 * to be real. Replacing this module with a real, licensed ingestion pipeline is
 * the M3 follow-up once a legally usable source is approved.
 *
 * Values are derived deterministically from a published cost index
 * (New York = 100), a per-category elasticity and a fixed sample FX table. No
 * randomness is used, so every run produces identical output.
 */

export const SAMPLE_DATASET_KIND = "synthetic-sample" as const;
export const SAMPLE_SOURCE_ID = "sample-generator-v1" as const;
export const SAMPLE_SOURCE_NAME =
  "LifeCost illustrative sample generator v1" as const;
export const SAMPLE_QUALITY = "illustrative" as const;
export const SAMPLE_COLLECTED_AT = "2026-01-01T00:00:00.000Z" as const;

/** Base monthly cost in USD at a cost index of 100 (New York). */
const baseMonthlyUsd: Record<string, number> = {
  HOUSING: 2600,
  FOOD: 450,
  TRANSPORT: 130,
  HEALTHCARE: 400,
  UTILITIES: 180,
  EDUCATION: 1200,
  ENTERTAINMENT: 350,
};

/**
 * Category elasticity against the city cost index.
 *
 * A flat linear scaling would make every category differ by the exact same
 * percentage between two cities, which is not how cost of living behaves:
 * housing and childcare spread far more than a transit pass or a utility bill.
 * Applying a per-category exponent keeps the sample internally plausible and
 * stops the comparison table from showing seven identical deltas.
 *
 * Still synthetic: the numbers are shaped, not measured.
 */
const categoryElasticity: Record<string, number> = {
  HOUSING: 1.25,
  FOOD: 0.85,
  TRANSPORT: 0.7,
  HEALTHCARE: 0.9,
  UTILITIES: 0.8,
  EDUCATION: 1.05,
  ENTERTAINMENT: 0.9,
};

/** Fixed sample FX table: local currency units per 1 USD. Illustrative only. */
export const sampleFxRates: Record<string, number> = {
  IDR: 16200,
  SGD: 1.35,
  MYR: 4.7,
  THB: 36,
  VND: 25400,
  PHP: 58,
  JPY: 150,
  KRW: 1350,
  CNY: 7.2,
  INR: 84,
  AED: 3.67,
  SAR: 3.75,
  EUR: 0.92,
  GBP: 0.79,
  SEK: 10.8,
  PLN: 4.0,
  USD: 1,
  CAD: 1.37,
  MXN: 18,
  BRL: 5.4,
  AUD: 1.5,
  NZD: 1.65,
  ZAR: 18.5,
  NGN: 1500,
  KES: 129,
  EGP: 48,
};

const measurementByCategory = new Map(
  measurementDefinitions.map((m) => [m.categoryCode, m]),
);

export interface SampleObservation {
  citySlug: string;
  categoryCode: string;
  measurementCode: string;
  unit: string;
  currencyCode: string;
  /** Integer minor units in the local currency. */
  amountMinor: number;
  /** Human-readable major-unit amount as a decimal string. */
  amountMajor: string;
  datasetKind: typeof SAMPLE_DATASET_KIND;
  sourceId: typeof SAMPLE_SOURCE_ID;
  sourceName: typeof SAMPLE_SOURCE_NAME;
  quality: typeof SAMPLE_QUALITY;
  collectedAt: typeof SAMPLE_COLLECTED_AT;
}

function toMinor(majorAmount: number, minorUnit: number): {
  amountMinor: number;
  amountMajor: string;
} {
  const scale = 10 ** minorUnit;
  const amountMinor = Math.round(majorAmount * scale);
  const amountMajor = (amountMinor / scale).toFixed(minorUnit);
  return { amountMinor, amountMajor };
}

function buildObservation(
  citySlug: string,
  costIndex: number,
  currencyCode: string,
  categoryCode: string,
): SampleObservation {
  const measurement = measurementByCategory.get(categoryCode);
  if (!measurement) {
    throw new Error(`No measurement definition for category ${categoryCode}`);
  }
  const currency = getCurrency(currencyCode);
  if (!currency) {
    throw new Error(`No currency reference for code ${currencyCode}`);
  }
  const base = baseMonthlyUsd[categoryCode];
  const elasticity = categoryElasticity[categoryCode];
  const fx = sampleFxRates[currencyCode];
  if (base === undefined || elasticity === undefined || fx === undefined) {
    throw new Error(`Sample data missing inputs for ${categoryCode}/${currencyCode}`);
  }

  const usd = base * (costIndex / 100) ** elasticity;
  const localMajor = usd * fx;
  const { amountMinor, amountMajor } = toMinor(localMajor, currency.minorUnit);

  return {
    citySlug,
    categoryCode,
    measurementCode: measurement.code,
    unit: measurement.unit,
    currencyCode,
    amountMinor,
    amountMajor,
    datasetKind: SAMPLE_DATASET_KIND,
    sourceId: SAMPLE_SOURCE_ID,
    sourceName: SAMPLE_SOURCE_NAME,
    quality: SAMPLE_QUALITY,
    collectedAt: SAMPLE_COLLECTED_AT,
  };
}

export const sampleObservations: SampleObservation[] = cities.flatMap((city) =>
  costCategories.map((category) =>
    buildObservation(city.slug, city.costIndex, city.currencyCode, category.code),
  ),
);

const observationsByCity = new Map<string, SampleObservation[]>();
for (const observation of sampleObservations) {
  const list = observationsByCity.get(observation.citySlug) ?? [];
  list.push(observation);
  observationsByCity.set(observation.citySlug, list);
}

export function getSampleObservationsForCity(
  slug: string,
): SampleObservation[] {
  return observationsByCity.get(slug.toLowerCase()) ?? [];
}
