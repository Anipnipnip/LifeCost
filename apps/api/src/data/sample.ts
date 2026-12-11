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
 *
 * Revised 2026-12-04: figures now reflect mid-range LOCAL cost of living
 * (not expat standard). Jakarta target ≈ IDR 6–8 juta / month.
 * [HOUSING, FOOD, TRANSPORT, HEALTHCARE, UTILITIES, EDUCATION, ENTERTAINMENT]
 */
const monthlyUsdByCity: Record<string, MonthlyUsd> = {
  // ── South-East Asia ───────────────────────────────────────────────────────
  // Jakarta: kos/studio IDR 2jt, warung+groceries IDR 1.3jt → total ~IDR 6.4jt
  jakarta:            [120,  71,  16,  11,  24,  92,  24],
  // Denpasar: harga naik post-pandemi tapi masih lokal → ~IDR 7.9jt
  denpasar:           [152,  82,  19,  14,  27,  98,  38],
  // Singapore: 1BR central SGD 2,800, mahal keseluruhan → ~SGD 4,200
  singapore:          [2200, 300,  90, 100, 100, 700, 200],
  // KL: sewa 1BR RM 1,600, biaya hidup RM 2,400 total
  "kuala-lumpur":     [295, 125,  22,  22,  36, 110,  90],
  // Bangkok: sewa THB 12,000, total ~THB 32,000
  bangkok:            [370, 135,  34,  33,  58, 170, 110],
  // HCMC: sewa VND 7jt, total ~VND 16jt
  "ho-chi-minh-city": [260, 105,   9,  20,  30,  95,  60],
  // Manila: sewa PHP 20,000, total ~PHP 50,000
  manila:             [340, 135,  14,  26,  48,  95,  95],

  // ── East Asia ─────────────────────────────────────────────────────────────
  // Tokyo: 1BR JPY 110,000 central → total ~JPY 280,000
  tokyo:              [870, 260,  85,  85,  95, 320, 230],
  // Seoul: 1BR KRW 900,000 + 보증금 → total ~KRW 2.1jt
  seoul:              [720, 230,  52,  65,  85, 360, 200],
  // Shanghai: 1BR CNY 5,500 → total ~CNY 10,000
  shanghai:           [660, 185,  18,  50,  45, 350, 180],
  // Mumbai: 1BR INR 35,000 → total ~INR 72,000
  mumbai:             [420, 100,   8,  20,  25, 130,  90],

  // ── Middle East ───────────────────────────────────────────────────────────
  // Dubai: 1BR AED 6,500/mo → total ~AED 10,000
  dubai:              [1770, 310,  90, 150, 130, 540, 290],

  // ── Western Europe ────────────────────────────────────────────────────────
  // Berlin: 1BR EUR 1,100 → total ~EUR 2,100
  berlin:             [1100, 220,  52, 190, 190, 360, 210],
  // Munich: 1BR EUR 1,500 → total ~EUR 2,500
  munich:             [1500, 240,  56, 190, 200, 420, 230],
  // Paris: 1BR EUR 1,300 → total ~EUR 2,400
  paris:              [1300, 260,  72, 110, 120, 500, 240],
  // Amsterdam: 1BR EUR 1,700 → total ~EUR 2,800
  amsterdam:          [1700, 250,  88, 140, 170, 560, 240],
  // Madrid: 1BR EUR 950 → total ~EUR 1,750
  madrid:             [ 950, 210,  38,  60, 100, 260, 180],
  // Rome: 1BR EUR 900 → total ~EUR 1,750
  rome:               [ 900, 220,  36,  45, 130, 290, 180],

  // ── Northern Europe ───────────────────────────────────────────────────────
  // London: 1BR GBP 1,800 → total ~GBP 3,100
  london:             [2200, 290, 170,  38, 160, 900, 270],
  // Stockholm: 1BR SEK 12,000 → total ~SEK 21,000
  stockholm:          [1150, 260,  82,  32,  78, 150, 250],

  // ── Eastern Europe ────────────────────────────────────────────────────────
  // Warsaw: 1BR PLN 2,800 → total ~PLN 5,200
  warsaw:             [ 620, 180,  26,  50, 100, 175, 140],

  // ── North America ─────────────────────────────────────────────────────────
  // New York: 1BR USD 3,000+ → total ~USD 5,500
  "new-york":         [3000, 370, 115, 340, 150, 1250, 350],
  // San Francisco: 1BR USD 2,800 → total ~USD 5,200
  "san-francisco":    [2800, 390,  75, 340, 150, 1400, 350],
  // Toronto: 1BR CAD 2,100 → total ~CAD 4,000
  toronto:            [1550, 275,  85,  75, 130,  800, 260],
  // Mexico City: 1BR MXN 10,000 → total ~MXN 22,000
  "mexico-city":      [ 500, 165,  13,  38,  38, 220, 120],

  // ── South America ─────────────────────────────────────────────────────────
  // São Paulo: 1BR BRL 2,800 → total ~BRL 6,800
  "sao-paulo":        [ 440, 185,  27,  55,  60, 270, 130],

  // ── Oceania ───────────────────────────────────────────────────────────────
  // Sydney: 1BR AUD 2,200 → total ~AUD 3,500
  sydney:             [1650, 300, 115,  90, 150, 800, 280],
  // Auckland: 1BR NZD 2,000 → total ~NZD 3,200
  auckland:           [1300, 285,  85,  70, 145, 640, 220],

  // ── Africa ────────────────────────────────────────────────────────────────
  // Cape Town: 1BR ZAR 9,000 → total ~ZAR 20,000
  "cape-town":        [ 480, 160,  28,  60,  80, 170, 135],
  // Lagos: 1BR NGN 500,000 → total ~NGN 1.2M
  lagos:              [ 350, 110,  16,  25,  60, 170,  90],
  // Nairobi: 1BR KES 45,000 → total ~KES 110,000
  nairobi:            [ 320, 110,  20,  26,  40, 160,  97],
  // Cairo: 1BR EGP 8,000 → total ~EGP 28,000
  cairo:              [ 170,  90,   7,  15,  22, 110,  70],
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
