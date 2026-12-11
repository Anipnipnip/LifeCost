/**
 * Public references used to sanity-check the editorial cost estimates.
 * Keep in sync with COST_REFERENCES in apps/api/src/data/sample.ts.
 * Nothing here is imported or redistributed as data; each entry is a link
 * to the original publisher, retrieved on the date shown.
 */
export interface CostReference {
  title: string;
  publisher: string;
  url: string;
  usedFor: string;
  retrievedAt: string;
}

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
    publisher: "RinggitPlus, citing DOSM",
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
