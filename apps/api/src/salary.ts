/**
 * Salary amounts are handled as integer minor units (cents, whole rupiah, ...)
 * so no binary floating point is involved. The user types a plain decimal
 * string; these helpers convert it to and from minor units.
 */

/**
 * Converts "4500.50" into minor units for a currency with `minorUnit`
 * decimals. Returns null when the text is not a plain non-negative decimal,
 * has more decimals than the currency allows, or is too large to be exact.
 */
export function parseAmountToMinor(
  amount: string,
  minorUnit: number,
): number | null {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(amount.trim());
  if (!match) return null;
  const whole = match[1] ?? "";
  const fraction = match[2] ?? "";
  if (fraction.length > minorUnit) return null;

  const digits = `${whole}${fraction.padEnd(minorUnit, "0")}`;
  const minor = Number(digits);
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Converts minor units back to a plain decimal string, e.g. 450050 -> "4500.50". */
export function formatMinorAsMajor(minor: number, minorUnit: number): string {
  if (minorUnit === 0) return String(minor);
  const text = String(minor).padStart(minorUnit + 1, "0");
  const whole = text.slice(0, text.length - minorUnit);
  const fraction = text.slice(text.length - minorUnit);
  return `${whole}.${fraction}`;
}
