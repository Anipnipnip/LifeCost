import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CitySummary } from "../lib/api";
import {
  HeroShowcase,
  pickShowcaseCities,
  SHOWCASE_INTERVAL_MS,
  spreadOut,
} from "./hero-showcase";

function city(
  slug: string,
  name: string,
  countryName: string,
  countryIso2: string,
): CitySummary {
  return {
    slug,
    name,
    countryIso2,
    timezone: "UTC",
    currencyCode: "USD",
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

const cities = [
  city("jakarta", "Jakarta", "Indonesia", "ID"),
  city("denpasar", "Denpasar (Bali)", "Indonesia", "ID"),
  city("paris", "Paris", "France", "FR"),
  city("tokyo", "Tokyo", "Japan", "JP"),
];

describe("spreadOut", () => {
  it("keeps every item exactly once", () => {
    const input = Array.from({ length: 29 }, (_, i) => i);
    const output = spreadOut(input);
    expect(output).toHaveLength(29);
    expect([...output].sort((a, b) => a - b)).toEqual(input);
  });

  it("moves neighbours far apart in the original order", () => {
    const output = spreadOut(Array.from({ length: 29 }, (_, i) => i));
    expect(output[1]).not.toBe(1);
    expect(Math.abs((output[1] ?? 0) - (output[0] ?? 0))).toBeGreaterThan(2);
  });

  it("leaves very short lists alone", () => {
    expect(spreadOut([1, 2])).toEqual([1, 2]);
  });
});

describe("pickShowcaseCities", () => {
  it("uses one city per country and skips cities without a photo", () => {
    const picked = pickShowcaseCities([
      ...cities,
      city("atlantis", "Atlantis", "Nowhere", "ZZ"),
    ]);
    const countries = picked.map((c) => c.countryIso2);
    expect(new Set(countries).size).toBe(countries.length);
    expect(picked.map((c) => c.slug)).not.toContain("atlantis");
    expect(picked.map((c) => c.slug)).not.toContain("denpasar");
    expect(picked).toHaveLength(3);
  });
});

describe("HeroShowcase", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps changing to a city from another country", () => {
    render(<HeroShowcase cities={cities} />);
    const first = screen.getByRole("img").getAttribute("aria-label");
    expect(first).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(SHOWCASE_INTERVAL_MS + 50);
    });
    const second = screen.getByRole("img").getAttribute("aria-label");
    expect(second).not.toBe(first);

    act(() => {
      vi.advanceTimersByTime(SHOWCASE_INTERVAL_MS + 50);
    });
    const third = screen.getByRole("img").getAttribute("aria-label");
    expect(third).not.toBe(second);
  });

  it("names the city and country of the photo on show", () => {
    render(<HeroShowcase cities={cities} />);
    const label = screen.getByRole("img").getAttribute("aria-label") ?? "";
    expect(label).toMatch(/Indonesia|France|Japan/);
  });

  it("shows nothing broken while the cities are still loading", () => {
    render(<HeroShowcase cities={[]} />);
    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(screen.queryByText("undefined")).not.toBeInTheDocument();
  });
});
