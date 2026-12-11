/**
 * Display helpers.
 *
 * Money is formatted from the API's decimal strings using Intl, so the value
 * shown is exactly the value the API produced — no client-side re-rounding.
 * The IDR column is a supplementary conversion from the illustrative FX table
 * and is always labelled as such in the UI.
 */

const formatterCache = new Map<string, Intl.NumberFormat>();

const ZERO_DECIMAL = new Set(["IDR", "JPY", "VND", "KRW"]);

function formatterFor(currencyCode: string): Intl.NumberFormat {
  const cached = formatterCache.get(currencyCode);
  if (cached) return cached;

  let formatter: Intl.NumberFormat;
  try {
    formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: ZERO_DECIMAL.has(currencyCode) ? 0 : 2,
      minimumFractionDigits: 0,
    });
  } catch {
    formatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
  }

  formatterCache.set(currencyCode, formatter);
  return formatter;
}

/** Formats a major-unit amount, or an em dash when the value is missing. */
export function formatMoney(
  amount: string | number | null | undefined,
  currencyCode: string,
): string {
  if (amount === null || amount === undefined || amount === "") return "—";
  const value = typeof amount === "number" ? amount : Number(amount);
  if (!Number.isFinite(value)) return "—";
  return formatterFor(currencyCode).format(value);
}

/** Converts a major-unit amount into IDR using the illustrative FX table. */
export function toIdr(
  amount: string | number | null | undefined,
  currencyCode: string,
  rates: Record<string, number> | undefined,
): number | null {
  if (amount === null || amount === undefined || !rates) return null;
  const value = typeof amount === "number" ? amount : Number(amount);
  const local = rates[currencyCode];
  const idr = rates.IDR;
  if (!Number.isFinite(value) || !local || !idr) return null;
  return (value / local) * idr;
}

/** Formats a signed percentage difference, e.g. "+18.4%" or "−9.1%". */
export function formatPercent(
  value: number | null | undefined,
  digits = 1,
): string {
  if (value === null || value === undefined || !Number.isFinite(value))
    return "—";
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toFixed(digits)}%`;
}

/** Formats a ratio such as 2.31×. */
export function formatRatio(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value))
    return "—";
  return `${value.toFixed(2)}×`;
}

export function formatDate(
  iso: string | null | undefined,
  lang: "en" | "id" = "en",
): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}°${latDir}, ${Math.abs(lng).toFixed(2)}°${lngDir}`;
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
