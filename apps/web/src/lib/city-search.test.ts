import { describe, expect, it } from "vitest";
import type { CitySummary } from "./api";
import { rankCities } from "./city-search";

function city(
  slug: string,
  name: string,
  countryName: string,
  currencyCode = "USD",
  countryIso2 = "XX",
): CitySummary {
  return {
    slug,
    name,
    countryIso2,
    timezone: "UTC",
    currencyCode,
    latitude: 0,
    longitude: 0,
    costIndex: 50,
    countryName,
    countryIso3: "XXX",
    totalMonthlyMinor: 1,
    totalMonthlyMajor: "0.01",
    observationCount: 1,
    datasetKind: "synthetic-sample",
  };
}

const list = [
  city("mumbai", "Mumbai", "India", "INR", "IN"),
  city("jakarta", "Jakarta", "Indonesia", "IDR", "ID"),
  city("denpasar", "Denpasar (Bali)", "Indonesia", "IDR", "ID"),
  city("berlin", "Berlin", "Germany", "EUR", "DE"),
];

describe("rankCities", () => {
  it("returns the whole list for an empty search", () => {
    expect(rankCities(list, "  ")).toBe(list);
  });

  it("puts an exact name match first", () => {
    expect(rankCities(list, "Jakarta")[0]?.slug).toBe("jakarta");
  });

  it("is case-insensitive and matches name prefixes", () => {
    expect(rankCities(list, "JAK")[0]?.slug).toBe("jakarta");
  });

  it("ranks a country match below a city-name match and keeps list order for ties", () => {
    const result = rankCities(list, "indo").map((c) => c.slug);
    expect(result).toEqual(["jakarta", "denpasar"]);
  });

  it("returns nothing when no city matches", () => {
    expect(rankCities(list, "zzz")).toEqual([]);
  });
});
