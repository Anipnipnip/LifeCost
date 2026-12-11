/**
 * Cleans what a person types into the salary box into a plain decimal string
 * ("15000000" or "4500.50"), or null when it cannot be read as a number.
 *
 * Spaces are dropped. A comma is accepted only as a US-style thousands
 * separator ("15,000,000"). Anything else (letters, a minus sign, "15.000.000")
 * is refused rather than guessed at, because a wrong guess changes the amount.
 * The API repeats the check and applies the currency's decimal rules.
 */
export function normalizeSalaryInput(raw: string): string | null {
  const text = raw.replace(/\s+/g, "");
  if (text === "") return null;

  const grouped = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text);
  const candidate = grouped ? text.replaceAll(",", "") : text;
  return /^\d{1,13}(\.\d{1,4})?$/.test(candidate) ? candidate : null;
}
