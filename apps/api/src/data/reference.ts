/**
 * Reference geography dataset (real, openly sourced reference data).
 *
 * - Country codes and names: ISO 3166-1 alpha-2 / alpha-3.
 * - Regions and subregions: UN M.49 classification.
 * - Capital cities and IANA time zones: public reference data.
 *
 * This is master/reference data only. It carries no price information. Price
 * observations live in the sample dataset and are always labelled separately
 * so reference geography is never mistaken for cost data.
 */

export interface CountryRecord {
  iso2: string;
  iso3: string;
  numericCode: string;
  name: string;
  region: string;
  subregion: string;
  capital: string;
  defaultCurrencyCode: string;
  callingCode: string;
}

export interface CityRecord {
  slug: string;
  name: string;
  countryIso2: string;
  timezone: string;
  currencyCode: string;
  latitude: number;
  longitude: number;
  /** Relative monthly cost index, New York = 100. See sample.ts provenance. */
  costIndex: number;
}

export interface CostCategoryRecord {
  code: string;
  name: string;
  description: string;
  /** Sort order in the UI. */
  sortOrder: number;
}

export interface MeasurementDefinitionRecord {
  code: string;
  categoryCode: string;
  name: string;
  /** Canonical comparable unit, e.g. "MONTH". */
  unit: string;
  description: string;
}

export const countries: CountryRecord[] = [
  { iso2: "ID", iso3: "IDN", numericCode: "360", name: "Indonesia", region: "Asia", subregion: "South-Eastern Asia", capital: "Jakarta", defaultCurrencyCode: "IDR", callingCode: "+62" },
  { iso2: "SG", iso3: "SGP", numericCode: "702", name: "Singapore", region: "Asia", subregion: "South-Eastern Asia", capital: "Singapore", defaultCurrencyCode: "SGD", callingCode: "+65" },
  { iso2: "MY", iso3: "MYS", numericCode: "458", name: "Malaysia", region: "Asia", subregion: "South-Eastern Asia", capital: "Kuala Lumpur", defaultCurrencyCode: "MYR", callingCode: "+60" },
  { iso2: "TH", iso3: "THA", numericCode: "764", name: "Thailand", region: "Asia", subregion: "South-Eastern Asia", capital: "Bangkok", defaultCurrencyCode: "THB", callingCode: "+66" },
  { iso2: "VN", iso3: "VNM", numericCode: "704", name: "Vietnam", region: "Asia", subregion: "South-Eastern Asia", capital: "Hanoi", defaultCurrencyCode: "VND", callingCode: "+84" },
  { iso2: "PH", iso3: "PHL", numericCode: "608", name: "Philippines", region: "Asia", subregion: "South-Eastern Asia", capital: "Manila", defaultCurrencyCode: "PHP", callingCode: "+63" },
  { iso2: "JP", iso3: "JPN", numericCode: "392", name: "Japan", region: "Asia", subregion: "Eastern Asia", capital: "Tokyo", defaultCurrencyCode: "JPY", callingCode: "+81" },
  { iso2: "KR", iso3: "KOR", numericCode: "410", name: "South Korea", region: "Asia", subregion: "Eastern Asia", capital: "Seoul", defaultCurrencyCode: "KRW", callingCode: "+82" },
  { iso2: "CN", iso3: "CHN", numericCode: "156", name: "China", region: "Asia", subregion: "Eastern Asia", capital: "Beijing", defaultCurrencyCode: "CNY", callingCode: "+86" },
  { iso2: "IN", iso3: "IND", numericCode: "356", name: "India", region: "Asia", subregion: "Southern Asia", capital: "New Delhi", defaultCurrencyCode: "INR", callingCode: "+91" },
  { iso2: "AE", iso3: "ARE", numericCode: "784", name: "United Arab Emirates", region: "Asia", subregion: "Western Asia", capital: "Abu Dhabi", defaultCurrencyCode: "AED", callingCode: "+971" },
  { iso2: "SA", iso3: "SAU", numericCode: "682", name: "Saudi Arabia", region: "Asia", subregion: "Western Asia", capital: "Riyadh", defaultCurrencyCode: "SAR", callingCode: "+966" },
  { iso2: "DE", iso3: "DEU", numericCode: "276", name: "Germany", region: "Europe", subregion: "Western Europe", capital: "Berlin", defaultCurrencyCode: "EUR", callingCode: "+49" },
  { iso2: "FR", iso3: "FRA", numericCode: "250", name: "France", region: "Europe", subregion: "Western Europe", capital: "Paris", defaultCurrencyCode: "EUR", callingCode: "+33" },
  { iso2: "NL", iso3: "NLD", numericCode: "528", name: "Netherlands", region: "Europe", subregion: "Western Europe", capital: "Amsterdam", defaultCurrencyCode: "EUR", callingCode: "+31" },
  { iso2: "ES", iso3: "ESP", numericCode: "724", name: "Spain", region: "Europe", subregion: "Southern Europe", capital: "Madrid", defaultCurrencyCode: "EUR", callingCode: "+34" },
  { iso2: "IT", iso3: "ITA", numericCode: "380", name: "Italy", region: "Europe", subregion: "Southern Europe", capital: "Rome", defaultCurrencyCode: "EUR", callingCode: "+39" },
  { iso2: "GB", iso3: "GBR", numericCode: "826", name: "United Kingdom", region: "Europe", subregion: "Northern Europe", capital: "London", defaultCurrencyCode: "GBP", callingCode: "+44" },
  { iso2: "SE", iso3: "SWE", numericCode: "752", name: "Sweden", region: "Europe", subregion: "Northern Europe", capital: "Stockholm", defaultCurrencyCode: "SEK", callingCode: "+46" },
  { iso2: "PL", iso3: "POL", numericCode: "616", name: "Poland", region: "Europe", subregion: "Eastern Europe", capital: "Warsaw", defaultCurrencyCode: "PLN", callingCode: "+48" },
  { iso2: "US", iso3: "USA", numericCode: "840", name: "United States", region: "Americas", subregion: "Northern America", capital: "Washington, D.C.", defaultCurrencyCode: "USD", callingCode: "+1" },
  { iso2: "CA", iso3: "CAN", numericCode: "124", name: "Canada", region: "Americas", subregion: "Northern America", capital: "Ottawa", defaultCurrencyCode: "CAD", callingCode: "+1" },
  { iso2: "MX", iso3: "MEX", numericCode: "484", name: "Mexico", region: "Americas", subregion: "Central America", capital: "Mexico City", defaultCurrencyCode: "MXN", callingCode: "+52" },
  { iso2: "BR", iso3: "BRA", numericCode: "076", name: "Brazil", region: "Americas", subregion: "South America", capital: "Brasília", defaultCurrencyCode: "BRL", callingCode: "+55" },
  { iso2: "AU", iso3: "AUS", numericCode: "036", name: "Australia", region: "Oceania", subregion: "Australia and New Zealand", capital: "Canberra", defaultCurrencyCode: "AUD", callingCode: "+61" },
  { iso2: "NZ", iso3: "NZL", numericCode: "554", name: "New Zealand", region: "Oceania", subregion: "Australia and New Zealand", capital: "Wellington", defaultCurrencyCode: "NZD", callingCode: "+64" },
  { iso2: "ZA", iso3: "ZAF", numericCode: "710", name: "South Africa", region: "Africa", subregion: "Southern Africa", capital: "Pretoria", defaultCurrencyCode: "ZAR", callingCode: "+27" },
  { iso2: "NG", iso3: "NGA", numericCode: "566", name: "Nigeria", region: "Africa", subregion: "Western Africa", capital: "Abuja", defaultCurrencyCode: "NGN", callingCode: "+234" },
  { iso2: "KE", iso3: "KEN", numericCode: "404", name: "Kenya", region: "Africa", subregion: "Eastern Africa", capital: "Nairobi", defaultCurrencyCode: "KES", callingCode: "+254" },
  { iso2: "EG", iso3: "EGY", numericCode: "818", name: "Egypt", region: "Africa", subregion: "Northern Africa", capital: "Cairo", defaultCurrencyCode: "EGP", callingCode: "+20" },
];

export const cities: CityRecord[] = [
  { slug: "jakarta", name: "Jakarta", countryIso2: "ID", timezone: "Asia/Jakarta", currencyCode: "IDR", latitude: -6.2088, longitude: 106.8456, costIndex: 34 },
  { slug: "denpasar", name: "Denpasar (Bali)", countryIso2: "ID", timezone: "Asia/Makassar", currencyCode: "IDR", latitude: -8.6705, longitude: 115.2126, costIndex: 39 },
  { slug: "singapore", name: "Singapore", countryIso2: "SG", timezone: "Asia/Singapore", currencyCode: "SGD", latitude: 1.3521, longitude: 103.8198, costIndex: 92 },
  { slug: "kuala-lumpur", name: "Kuala Lumpur", countryIso2: "MY", timezone: "Asia/Kuala_Lumpur", currencyCode: "MYR", latitude: 3.139, longitude: 101.6869, costIndex: 33 },
  { slug: "bangkok", name: "Bangkok", countryIso2: "TH", timezone: "Asia/Bangkok", currencyCode: "THB", latitude: 13.7563, longitude: 100.5018, costIndex: 35 },
  { slug: "ho-chi-minh-city", name: "Ho Chi Minh City", countryIso2: "VN", timezone: "Asia/Ho_Chi_Minh", currencyCode: "VND", latitude: 10.8231, longitude: 106.6297, costIndex: 31 },
  { slug: "manila", name: "Manila", countryIso2: "PH", timezone: "Asia/Manila", currencyCode: "PHP", latitude: 14.5995, longitude: 120.9842, costIndex: 34 },
  { slug: "tokyo", name: "Tokyo", countryIso2: "JP", timezone: "Asia/Tokyo", currencyCode: "JPY", latitude: 35.6762, longitude: 139.6503, costIndex: 84 },
  { slug: "seoul", name: "Seoul", countryIso2: "KR", timezone: "Asia/Seoul", currencyCode: "KRW", latitude: 37.5665, longitude: 126.978, costIndex: 78 },
  { slug: "shanghai", name: "Shanghai", countryIso2: "CN", timezone: "Asia/Shanghai", currencyCode: "CNY", latitude: 31.2304, longitude: 121.4737, costIndex: 52 },
  { slug: "mumbai", name: "Mumbai", countryIso2: "IN", timezone: "Asia/Kolkata", currencyCode: "INR", latitude: 19.076, longitude: 72.8777, costIndex: 27 },
  { slug: "dubai", name: "Dubai", countryIso2: "AE", timezone: "Asia/Dubai", currencyCode: "AED", latitude: 25.2048, longitude: 55.2708, costIndex: 72 },
  { slug: "berlin", name: "Berlin", countryIso2: "DE", timezone: "Europe/Berlin", currencyCode: "EUR", latitude: 52.52, longitude: 13.405, costIndex: 68 },
  { slug: "munich", name: "Munich", countryIso2: "DE", timezone: "Europe/Berlin", currencyCode: "EUR", latitude: 48.1351, longitude: 11.582, costIndex: 76 },
  { slug: "paris", name: "Paris", countryIso2: "FR", timezone: "Europe/Paris", currencyCode: "EUR", latitude: 48.8566, longitude: 2.3522, costIndex: 82 },
  { slug: "amsterdam", name: "Amsterdam", countryIso2: "NL", timezone: "Europe/Amsterdam", currencyCode: "EUR", latitude: 52.3676, longitude: 4.9041, costIndex: 80 },
  { slug: "madrid", name: "Madrid", countryIso2: "ES", timezone: "Europe/Madrid", currencyCode: "EUR", latitude: 40.4168, longitude: -3.7038, costIndex: 60 },
  { slug: "rome", name: "Rome", countryIso2: "IT", timezone: "Europe/Rome", currencyCode: "EUR", latitude: 41.9028, longitude: 12.4964, costIndex: 63 },
  { slug: "london", name: "London", countryIso2: "GB", timezone: "Europe/London", currencyCode: "GBP", latitude: 51.5074, longitude: -0.1278, costIndex: 90 },
  { slug: "stockholm", name: "Stockholm", countryIso2: "SE", timezone: "Europe/Stockholm", currencyCode: "SEK", latitude: 59.3293, longitude: 18.0686, costIndex: 74 },
  { slug: "warsaw", name: "Warsaw", countryIso2: "PL", timezone: "Europe/Warsaw", currencyCode: "PLN", latitude: 52.2297, longitude: 21.0122, costIndex: 45 },
  { slug: "new-york", name: "New York", countryIso2: "US", timezone: "America/New_York", currencyCode: "USD", latitude: 40.7128, longitude: -74.006, costIndex: 100 },
  { slug: "san-francisco", name: "San Francisco", countryIso2: "US", timezone: "America/Los_Angeles", currencyCode: "USD", latitude: 37.7749, longitude: -122.4194, costIndex: 104 },
  { slug: "toronto", name: "Toronto", countryIso2: "CA", timezone: "America/Toronto", currencyCode: "CAD", latitude: 43.6532, longitude: -79.3832, costIndex: 72 },
  { slug: "mexico-city", name: "Mexico City", countryIso2: "MX", timezone: "America/Mexico_City", currencyCode: "MXN", latitude: 19.4326, longitude: -99.1332, costIndex: 38 },
  { slug: "sao-paulo", name: "São Paulo", countryIso2: "BR", timezone: "America/Sao_Paulo", currencyCode: "BRL", latitude: -23.5505, longitude: -46.6333, costIndex: 37 },
  { slug: "sydney", name: "Sydney", countryIso2: "AU", timezone: "Australia/Sydney", currencyCode: "AUD", latitude: -33.8688, longitude: 151.2093, costIndex: 79 },
  { slug: "auckland", name: "Auckland", countryIso2: "NZ", timezone: "Pacific/Auckland", currencyCode: "NZD", latitude: -36.8485, longitude: 174.7633, costIndex: 70 },
  { slug: "cape-town", name: "Cape Town", countryIso2: "ZA", timezone: "Africa/Johannesburg", currencyCode: "ZAR", latitude: -33.9249, longitude: 18.4241, costIndex: 41 },
  { slug: "lagos", name: "Lagos", countryIso2: "NG", timezone: "Africa/Lagos", currencyCode: "NGN", latitude: 6.5244, longitude: 3.3792, costIndex: 30 },
  { slug: "nairobi", name: "Nairobi", countryIso2: "KE", timezone: "Africa/Nairobi", currencyCode: "KES", latitude: -1.2921, longitude: 36.8219, costIndex: 32 },
  { slug: "cairo", name: "Cairo", countryIso2: "EG", timezone: "Africa/Cairo", currencyCode: "EGP", latitude: 30.0444, longitude: 31.2357, costIndex: 26 },
];

export const costCategories: CostCategoryRecord[] = [
  { code: "HOUSING", name: "Housing", description: "Rent for a one-bedroom apartment.", sortOrder: 1 },
  { code: "FOOD", name: "Food & groceries", description: "Monthly groceries for one adult.", sortOrder: 2 },
  { code: "TRANSPORT", name: "Transport", description: "Monthly public transport pass.", sortOrder: 3 },
  { code: "HEALTHCARE", name: "Healthcare", description: "Basic monthly health coverage.", sortOrder: 4 },
  { code: "UTILITIES", name: "Utilities", description: "Standard monthly utilities bundle.", sortOrder: 5 },
  { code: "EDUCATION", name: "Education", description: "Monthly preschool fee.", sortOrder: 6 },
  { code: "ENTERTAINMENT", name: "Entertainment", description: "Monthly leisure and dining budget.", sortOrder: 7 },
];

export const measurementDefinitions: MeasurementDefinitionRecord[] = [
  { code: "rent_1br_centre", categoryCode: "HOUSING", name: "Monthly rent, 1BR city centre", unit: "MONTH", description: "Median monthly rent for a one-bedroom apartment in the city centre." },
  { code: "groceries_monthly_adult", categoryCode: "FOOD", name: "Monthly groceries, 1 adult", unit: "MONTH", description: "Cost of a standard monthly grocery basket for one adult." },
  { code: "transport_monthly_pass", categoryCode: "TRANSPORT", name: "Monthly public transport pass", unit: "MONTH", description: "Price of a monthly public transport pass." },
  { code: "health_basic_monthly", categoryCode: "HEALTHCARE", name: "Basic monthly health coverage", unit: "MONTH", description: "Typical monthly cost of basic health coverage." },
  { code: "utilities_monthly_standard", categoryCode: "UTILITIES", name: "Standard monthly utilities", unit: "MONTH", description: "Electricity, water and internet for a standard apartment." },
  { code: "preschool_monthly", categoryCode: "EDUCATION", name: "Preschool, monthly", unit: "MONTH", description: "Monthly fee for full-time preschool." },
  { code: "leisure_monthly", categoryCode: "ENTERTAINMENT", name: "Monthly leisure budget", unit: "MONTH", description: "Typical monthly budget for dining out and leisure." },
];

const countryByIso2 = new Map(countries.map((c) => [c.iso2, c]));
const cityBySlug = new Map(cities.map((c) => [c.slug, c]));

export function getCountry(iso2: string): CountryRecord | undefined {
  return countryByIso2.get(iso2.toUpperCase());
}

export function getCity(slug: string): CityRecord | undefined {
  return cityBySlug.get(slug.toLowerCase());
}

export function getCategory(code: string): CostCategoryRecord | undefined {
  return costCategories.find((c) => c.code === code.toUpperCase());
}
