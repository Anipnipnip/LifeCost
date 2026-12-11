/**
 * ISO 4217 currency reference data.
 *
 * `minorUnit` is the number of decimal digits used by the currency in minor
 * units (e.g. USD = 2 → cents, IDR = 0 → whole rupiah). Amounts are stored as
 * integer minor units everywhere in the API so arithmetic stays exact.
 *
 * Source: ISO 4217 currency codes and minor units (public reference data).
 */
export interface CurrencyRecord {
  code: string;
  name: string;
  minorUnit: number;
  symbol: string;
}

export const currencies: CurrencyRecord[] = [
  { code: "IDR", name: "Indonesian Rupiah", minorUnit: 0, symbol: "Rp" },
  { code: "USD", name: "US Dollar", minorUnit: 2, symbol: "$" },
  { code: "EUR", name: "Euro", minorUnit: 2, symbol: "€" },
  { code: "JPY", name: "Japanese Yen", minorUnit: 0, symbol: "¥" },
  { code: "GBP", name: "Pound Sterling", minorUnit: 2, symbol: "£" },
  { code: "SGD", name: "Singapore Dollar", minorUnit: 2, symbol: "S$" },
  { code: "MYR", name: "Malaysian Ringgit", minorUnit: 2, symbol: "RM" },
  { code: "THB", name: "Thai Baht", minorUnit: 2, symbol: "฿" },
  { code: "VND", name: "Vietnamese Dong", minorUnit: 0, symbol: "₫" },
  { code: "PHP", name: "Philippine Peso", minorUnit: 2, symbol: "₱" },
  { code: "KRW", name: "South Korean Won", minorUnit: 0, symbol: "₩" },
  { code: "CNY", name: "Chinese Yuan", minorUnit: 2, symbol: "¥" },
  { code: "INR", name: "Indian Rupee", minorUnit: 2, symbol: "₹" },
  { code: "AED", name: "UAE Dirham", minorUnit: 2, symbol: "د.إ" },
  { code: "SAR", name: "Saudi Riyal", minorUnit: 2, symbol: "﷼" },
  { code: "SEK", name: "Swedish Krona", minorUnit: 2, symbol: "kr" },
  { code: "PLN", name: "Polish Zloty", minorUnit: 2, symbol: "zł" },
  { code: "CAD", name: "Canadian Dollar", minorUnit: 2, symbol: "C$" },
  { code: "MXN", name: "Mexican Peso", minorUnit: 2, symbol: "Mex$" },
  { code: "BRL", name: "Brazilian Real", minorUnit: 2, symbol: "R$" },
  { code: "AUD", name: "Australian Dollar", minorUnit: 2, symbol: "A$" },
  { code: "NZD", name: "New Zealand Dollar", minorUnit: 2, symbol: "NZ$" },
  { code: "ZAR", name: "South African Rand", minorUnit: 2, symbol: "R" },
  { code: "NGN", name: "Nigerian Naira", minorUnit: 2, symbol: "₦" },
  { code: "KES", name: "Kenyan Shilling", minorUnit: 2, symbol: "KSh" },
  { code: "EGP", name: "Egyptian Pound", minorUnit: 2, symbol: "E£" },
];

const currencyByCode = new Map(currencies.map((c) => [c.code, c]));

export function getCurrency(code: string): CurrencyRecord | undefined {
  return currencyByCode.get(code.toUpperCase());
}
