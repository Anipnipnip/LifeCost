import { getCurrency } from "./currencies.js";
import { cities, costCategories, measurementDefinitions } from "./reference.js";

/**
 * EDITORIAL COST ESTIMATES — NOT OBSERVED MARKET PRICES.
 *
 * Each city has an explicit, hand-reviewed monthly estimate for one adult in
 * every cost category (see `monthlyUsdByCity`). The estimates were calibrated
 * against public reference points collected on 2026-12-03 (government
 * statistics, news reporting and public cost-of-living summaries, listed in
 * `COST_REFERENCES` and on the Data page) and against general knowledge.
 * No third-party dataset was imported or redistributed: the references were
 * only used to sanity-check the order of magnitude.
 *
 * Every figure is tagged:
 *
 *   datasetKind: "editorial-estimate"
 *   quality:     "estimate"
 *
 * and the UI labels it as an estimate, never as an observed price.
 * Replacing this module with a licensed, reviewed ingestion pipeline remains
 * the follow-up once a legally usable source is approved.
 *
 * Amounts are authored in USD per month and converted into the city's local
 * currency with the dated FX snapshot below, rounded to three significant
 * figures so they read as estimates rather than false-precision prices.
 * No randomness is used, so every run produces identical output.
 */
export const SAMPLE_DATASET_KIND = "editorial-estimate" as const;
export const SAMPLE_SOURCE_ID = "editorial-estimates-v2" as const;
export const SAMPLE_SOURCE_NAME = "LifeCost editorial estimates v2" as const;
export const SAMPLE_QUALITY = "estimate" as const;
export const SAMPLE_COLLECTED_AT = "2026-12-03T00:00:00.000Z" as const;

/** Category order used by `monthlyUsdByCity` tuples. */
const categoryOrder = [
  "HOUSING",
  "FOOD",
  "TRANSPORT",
  "HEALTHCARE",
  "UTILITIES",
  "EDUCATION",
  "ENTERTAINMENT",
] as const;

type MonthlyUsd = readonly [
  housing: number,
  food: number,
  transport: number,
  healthcare: number,
  utilities: number,
  education: number,
  entertainment: number,
];

/**
 * Estimated monthly cost for one adult in USD (housing = 1BR in the centre,
 * education = one preschool child, entertainment = dining out and leisure).
 */
const monthlyUsdByCity: Record<string, MonthlyUsd> = {
  jakarta: [370, 155, 30, 37, 62, 123, 123],
  denpasar: [450, 150, 35, 30, 70, 150, 150],
  singapore: [2900, 450, 90, 150, 170, 1100, 500],
  "kuala-lumpur": [385, 190, 30, 32, 53, 170, 150],
  bangkok: [520, 200, 50, 50, 90, 300, 200],
  "ho-chi-minh-city": [420, 170, 12, 30, 45, 150, 100],
  manila: [520, 210, 20, 40, 70, 150, 150],
  tokyo: [1250, 380, 90, 130, 150, 500, 400],
  seoul: [1000, 350, 60, 100, 130, 600, 350],
  shanghai: [1000, 250, 25, 70, 60, 600, 300],
  mumbai: [650, 160, 10, 30, 40, 200, 150],
  dubai: [1800, 420, 110, 200, 180, 800, 450],
  berlin: [1450, 300, 65, 260, 260, 500, 300],
  munich: [1900, 320, 70, 260, 280, 600, 330],
  paris: [1650, 350, 90, 150, 160, 700, 350],
  amsterdam: [2100, 340, 110, 180, 230, 800, 330],
  madrid: [1250, 280, 50, 80, 130, 350, 250],
  rome: [1150, 290, 45, 60, 170, 400, 250],
  london: [2900, 380, 200, 50, 220, 1300, 400],
  stockholm: [1500, 350, 100, 40, 100, 200, 350],
  warsaw: [900, 250, 35, 70, 150, 250, 200],
  "new-york": [4100, 500, 135, 450, 200, 1700, 500],
  "san-francisco": [3800, 520, 90, 450, 200, 1900, 500],
  toronto: [1900, 360, 100, 100, 170, 1000, 350],
  "mexico-city": [750, 250, 20, 60, 60, 350, 200],
  "sao-paulo": [600, 260, 40, 80, 90, 400, 200],
  sydney: [2100, 420, 150, 130, 200, 1100, 400],
  auckland: [1700, 400, 110, 100, 200, 900, 300],
  "cape-town": [650, 220, 40, 90, 110, 250, 200],
  lagos: [600, 180, 25, 40, 100, 300, 150],
  nairobi: [500, 170, 30, 40, 60, 250, 150],
  cairo: [300, 150, 10, 25, 35, 200, 120],
};

/**
 * FX snapshot dated 2026-12-03: local currency units per 1 USD.
 *
 * Sources: Frankfurter API (European Central Bank reference rates) for the
 * currencies it publishes; open.er-api.com (ExchangeRate-API open endpoint)
 * for VND, NGN, KES and EGP; AED and SAR are official pegs to the US dollar.
 * Rates are a snapshot for estimation, not live market quotes.
 */
export const FX_SNAPSHOT_DATE = "2026-12-03" as const;
export const sampleFxRates: Record<string, number> = {
  IDR: 18405,
  SGD: 1.2937,
  MYR: 4.1685,
  THB: 33.815,
  VND: 26170,
  PHP: 64.095,
  JPY: 160.35,
  KRW: 1321.5,
  CNY: 6.6587,
  INR: 92.97,
  AED: 3.6725,
  SAR: 3.75,
  EUR: 0.92362,
  GBP: 0.7703,
  SEK: 10.3653,
  PLN: 4.0939,
  USD: 1,
  CAD: 1.426,
  MXN: 19.6536,
  BRL: 5.6228,
  AUD: 1.5113,
  NZD: 1.851,
  ZAR: 17.3461,
  NGN: 1361.68,
  KES: 130.15,
  EGP: 54.0,
};

export interface CostReference {
  title: string;
  publisher: string;
  url: string;
  /** What the reference was used to check. */
  usedFor: string;
  retrievedAt: string;
}

/** Public references used to sanity-check the estimates (retrieved 2026-12-03). */
export const COST_REFERENCES: CostReference[] = [
  {
    title:
      "Biaya hidup di Jakarta: estimasi bulanan (rata-rata pengeluaran rumah tangga Jakarta Rp14,88 juta, survei BPS)",
    publisher: "BFI Finance, mengutip BPS",
    url: "https://www.bfi.co.id/en/blog/biaya-hidup-di-jakarta",
    usedFor: "Jakarta",
    retrievedAt: "2026-12-03",
  },
  {
    title:
      "Is it true that the cost of living in Jakarta is among the most expensive in the world?",
    publisher: "Kompas.id",
    url: "https://www.kompas.id/artikel/en-benarkah-biaya-hidup-di-jakarta-termasuk-yang-termahal-di-dunia",
    usedFor: "Jakarta rent and wages",
    retrievedAt: "2026-12-03",
  },
  {
    title: "Cost of Living in Jakarta 2026",
    publisher: "Wise",
    url: "https://wise.com/us/cost-of-living/indonesia/jakarta",
    usedFor: "Jakarta total (cross-check only)",
    retrievedAt: "2026-12-03",
  },
  {
    title: "Cost of Living & Safety (2026), Bali",
    publisher: "Expatsi",
    url: "https://expatsi.com/cities/indonesia/bali",
    usedFor: "Denpasar / Bali rent (cross-check only)",
    retrievedAt: "2026-12-03",
  },
  {
    title: "Cost of Living in Denpasar 2026",
    publisher: "Wise",
    url: "https://wise.com/us/cost-of-living/indonesia/denpasar",
    usedFor: "Denpasar total (cross-check only)",
    retrievedAt: "2026-12-03",
  },
  {
    title: "What percentage of your salary should go to rent in Malaysia?",
    publisher: "RinggitPlus, mengutip DOSM",
    url: "https://ringgitplus.com/en/blog/the-experts-corner/what-percentage-of-your-salary-should-go-to-rent-in-malaysia.html",
    usedFor: "Kuala Lumpur rent and wages",
    retrievedAt: "2026-12-03",
  },
  {
    title: "Cost of Living in Kuala Lumpur",
    publisher: "Livingcost",
    url: "https://livingcost.org/cost/malaysia/kuala-lumpur",
    usedFor: "Kuala Lumpur total (cross-check only)",
    retrievedAt: "2026-12-03",
  },
  {
    title: "Cost of living in Bangkok: rent, salaries and prices (2026)",
    publisher: "Expatica",
    url: "https://www.expatica.com/th/cost-of-living/bangkok/",
    usedFor: "Bangkok living costs",
    retrievedAt: "2026-12-03",
  },
  {
    title: "Rent in Bangkok vs Chiang Mai vs Phuket",
    publisher: "The Traveler",
    url: "https://www.thetraveler.org/rent-in-bangkok-vs-chiang-mai-vs-phuket-cost-comparison/",
    usedFor: "Bangkok 1BR rent",
    retrievedAt: "2026-12-03",
  },
  {
    title: "Cost of Living in Ho Chi Minh 2026",
    publisher: "Livingcost",
    url: "https://livingcost.org/cost/vietnam/ho-chi-minh",
    usedFor: "Ho Chi Minh City total (cross-check only)",
    retrievedAt: "2026-12-03",
  },
  {
    title: "Cost of Living in Manila 2026",
    publisher: "Wise",
    url: "https://wise.com/us/cost-of-living/philippines/manila",
    usedFor: "Manila total (cross-check only)",
    retrievedAt: "2026-12-03",
  },
  {
    title:
      "Frankfurter API: latest rates, base USD (European Central Bank reference rates)",
    publisher: "Frankfurter",
    url: "https://api.frankfurter.dev/v1/latest?base=USD",
    usedFor: "FX snapshot (most currencies)",
    retrievedAt: "2026-12-03",
  },
  {
    title: "Open exchange rates, base USD",
    publisher: "ExchangeRate-API",
    url: "https://open.er-api.com/v6/latest/USD",
    usedFor: "FX snapshot (VND, NGN, KES, EGP)",
    retrievedAt: "2026-12-03",
  },
];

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

function toMinor(
  majorAmount: number,
  minorUnit: number,
): {
  amountMinor: number;
  amountMajor: string;
} {
  // Three significant figures: estimates must not look more precise than they are.
  const rounded = Number(majorAmount.toPrecision(3));
  const scale = 10 ** minorUnit;
  const amountMinor = Math.round(rounded * scale);
  const amountMajor = (amountMinor / scale).toFixed(minorUnit);
  return { amountMinor, amountMajor };
}

function buildObservation(
  citySlug: string,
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
  const estimates = monthlyUsdByCity[citySlug];
  const categoryIndex = categoryOrder.indexOf(
    categoryCode as (typeof categoryOrder)[number],
  );
  const usd = estimates?.[categoryIndex];
  const fx = sampleFxRates[currencyCode];
  if (usd === undefined || fx === undefined) {
    throw new Error(
      `Estimate missing for ${citySlug}/${categoryCode}/${currencyCode}`,
    );
  }

  const { amountMinor, amountMajor } = toMinor(usd * fx, currency.minorUnit);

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
    buildObservation(city.slug, city.currencyCode, category.code),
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
