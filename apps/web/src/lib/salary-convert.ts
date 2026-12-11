/**
 * Converts a registered salary into the currency of the selected city so the
 * calculator can prefill the income field.
 *
 * Rates are "local currency units per 1 USD" (the snapshot served by the API).
 * The same currency returns the stored amount untouched. When a rate is
 * unknown the result is null, so the caller falls back to 0 instead of
 * inventing a number.
 */
export function convertSalary(
  amountMajor: string,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number> | undefined,
): string | null {
  if (fromCurrency === toCurrency) return amountMajor;
  const amount = Number(amountMajor);
  if (!Number.isFinite(amount) || amount < 0) return null;
  const from = rates?.[fromCurrency];
  const to = rates?.[toCurrency];
  if (!from || !to || from <= 0 || to <= 0) return null;
  const converted = (amount / from) * to;
  if (!Number.isFinite(converted)) return null;
  return String(Math.round(converted * 100) / 100);
}
