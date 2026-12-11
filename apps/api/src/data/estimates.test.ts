import { describe, expect, it } from "vitest";
import { cities, costCategories } from "./reference.js";
import {
  COST_REFERENCES,
  getSampleObservationsForCity,
  SAMPLE_QUALITY,
  sampleFxRates,
} from "./sample.js";

function monthlyTotalMajor(slug: string): number {
  return getSampleObservationsForCity(slug).reduce(
    (sum, o) => sum + Number(o.amountMajor),
    0,
  );
}

function monthlyTotalUsd(slug: string): number {
  const city = cities.find((c) => c.slug === slug);
  if (!city) throw new Error(`unknown city ${slug}`);
  return monthlyTotalMajor(slug) / (sampleFxRates[city.currencyCode] ?? 0);
}

describe("editorial cost estimates", () => {
  it("covers every city and category and is labelled as an estimate", () => {
    for (const city of cities) {
      const observations = getSampleObservationsForCity(city.slug);
      expect(observations).toHaveLength(costCategories.length);
      for (const o of observations) {
        expect(o.quality).toBe(SAMPLE_QUALITY);
        expect(o.datasetKind).toBe("editorial-estimate");
        expect(o.amountMinor).toBeGreaterThan(0);
      }
    }
  });

  it("keeps Indonesia and Malaysia in a realistic monthly range", () => {
    // Jakarta: public sources put a single adult at roughly USD 850-1,500.
    expect(monthlyTotalMajor("jakarta")).toBeGreaterThan(12_000_000);
    expect(monthlyTotalMajor("jakarta")).toBeLessThan(25_000_000);
    // Kuala Lumpur: roughly USD 900-1,400.
    expect(monthlyTotalMajor("kuala-lumpur")).toBeGreaterThan(3_500);
    expect(monthlyTotalMajor("kuala-lumpur")).toBeLessThan(6_500);
  });

  it("orders cities sensibly by total monthly cost in USD", () => {
    const usd = (slug: string) => monthlyTotalUsd(slug);
    expect(usd("jakarta")).toBeLessThan(usd("kuala-lumpur") * 1.2);
    expect(usd("kuala-lumpur")).toBeLessThan(usd("bangkok"));
    expect(usd("bangkok")).toBeLessThan(usd("tokyo"));
    expect(usd("tokyo")).toBeLessThan(usd("singapore"));
    expect(usd("singapore")).toBeLessThan(usd("new-york") * 1.1);
    expect(usd("cairo")).toBeLessThan(usd("jakarta"));
  });

  it("has an FX rate for every city currency and dated references", () => {
    for (const city of cities) {
      expect(sampleFxRates[city.currencyCode]).toBeGreaterThan(0);
    }
    expect(COST_REFERENCES.length).toBeGreaterThan(0);
    for (const reference of COST_REFERENCES) {
      expect(reference.url.startsWith("https://")).toBe(true);
      expect(reference.retrievedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
