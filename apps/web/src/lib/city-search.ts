import type { CitySummary } from "./api";

/** Lower is better; null means the city does not match the search text. */
export function matchRank(city: CitySummary, needle: string): number | null {
  const name = city.name.toLowerCase();
  const country = city.countryName.toLowerCase();
  if (name === needle) return 0;
  if (name.startsWith(needle)) return 1;
  if (name.includes(needle)) return 2;
  if (country.startsWith(needle)) return 3;
  if (country.includes(needle)) return 4;
  if (
    city.currencyCode.toLowerCase().includes(needle) ||
    city.countryIso2.toLowerCase().includes(needle)
  ) {
    return 5;
  }
  return null;
}

/**
 * Cities matching the text, best match first (ties keep list order).
 * An empty search returns the full list unchanged.
 */
export function rankCities(
  list: CitySummary[],
  rawNeedle: string,
): CitySummary[] {
  const needle = rawNeedle.trim().toLowerCase();
  if (!needle) return list;
  const ranked: { city: CitySummary; rank: number; index: number }[] = [];
  list.forEach((city, index) => {
    const rank = matchRank(city, needle);
    if (rank !== null) ranked.push({ city, rank, index });
  });
  ranked.sort((a, b) => a.rank - b.rank || a.index - b.index);
  return ranked.map((entry) => entry.city);
}
