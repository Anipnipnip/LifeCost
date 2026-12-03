import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ProvenanceBadge } from "../components/provenance-badge";
import { fetchProvenance, listCities, listCountries } from "../lib/api";
import { formatMoney } from "../lib/format";

const PRINCIPLES = [
  {
    title: "Provenance on every number",
    body: "Each published observation keeps its source, collection date and quality context attached, and the UI repeats them next to the figure.",
  },
  {
    title: "Missing is not zero",
    body: "No fabricated averages and no silent gaps. A category without an observation is excluded from totals and labelled as missing.",
  },
  {
    title: "Comparable units first",
    body: "Rents, groceries and transport are compared per month in the local currency before anything else is derived.",
  },
];

export function ExplorePage() {
  const cities = useQuery({ queryKey: ["cities"], queryFn: () => listCities() });
  const countries = useQuery({ queryKey: ["countries"], queryFn: listCountries });
  const provenance = useQuery({ queryKey: ["provenance"], queryFn: fetchProvenance });
  const [query, setQuery] = useState("");

  const needle = query.trim().toLowerCase();
  const cityMatches = (cities.data ?? []).filter(
    (city) =>
      !needle ||
      city.name.toLowerCase().includes(needle) ||
      city.countryName.toLowerCase().includes(needle) ||
      city.currencyCode.toLowerCase().includes(needle),
  );
  const countryMatches = (countries.data ?? []).filter(
    (country) =>
      needle !== "" && country.name.toLowerCase().includes(needle),
  );
  const noMatch = needle !== "" && cityMatches.length === 0 && countryMatches.length === 0;

  return (
    <>
      <section className="mx-auto w-full max-w-6xl px-4 pb-10 pt-14 sm:px-6 sm:pt-20">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-soft">
          Cost of living intelligence
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight text-brand sm:text-5xl">
          Know the cost before you move.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
          LifeCost compares how much daily life actually costs across
          destinations — with the source, date and confidence of every figure in
          plain sight.
        </p>

        <div className="mt-6">
          <ProvenanceBadge provenance={provenance.data ?? null} />
        </div>

        <div className="mt-6 flex w-full max-w-xl flex-col gap-2 rounded-xl border border-line bg-surface-raised p-2 shadow-sm sm:flex-row">
          <label htmlFor="destination-search" className="sr-only">
            Search a country or city
          </label>
          <input
            id="destination-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a country or city — e.g. Tokyo, Berlin, Jakarta"
            className="min-w-0 flex-1 rounded-lg bg-transparent px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
          />
          <Link
            to="/compare"
            className="rounded-lg bg-brand px-5 py-2.5 text-center text-sm font-semibold text-surface transition-colors hover:bg-brand-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/60"
          >
            Compare cities
          </Link>
        </div>

        {cities.isError && (
          <div role="alert" className="mt-4 max-w-xl rounded-lg border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
            Could not reach the API. Start it with `pnpm --filter lifecost-api dev` on port 4000.
          </div>
        )}

        {noMatch && (
          <p role="status" className="mt-4 max-w-xl rounded-lg border border-line bg-surface-raised px-4 py-3 text-sm text-ink-muted">
            "{query.trim()}" belum ada di daftar destinasi. Sample dataset baru
            mencakup Jakarta, Bali, Berlin, Tokyo dan New York.
          </p>
        )}
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-ink-muted">
            {needle ? `Cities matching "${query.trim()}"` : "Cities in the sample dataset"}
          </h2>
          <p className="text-xs text-ink-muted">
            {cityMatches.length} cit{cityMatches.length === 1 ? "y" : "ies"}
          </p>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cityMatches.map((city) => (
            <article
              key={city.slug}
              className="group flex flex-col justify-between rounded-xl border border-line bg-surface-raised p-5 transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-ink">{city.name}</h3>
                    <p className="text-sm text-ink-muted">{city.countryName}</p>
                  </div>
                  <span className="rounded-full border border-line px-2 py-0.5 text-xs font-semibold tabular-nums text-ink-muted">
                    index {city.costIndex}
                  </span>
                </div>

                <p className="mt-4 text-2xl font-semibold tabular-nums text-brand">
                  {formatMoney(city.totalMonthlyMajor, city.currencyCode)}
                  <span className="ml-1 text-xs font-medium text-ink-muted">/ month</span>
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {city.observationCount} observed categories · {city.currencyCode} ·{" "}
                  {city.timezone}
                </p>
              </div>

              <div className="mt-5 flex gap-2">
                <Link
                  to="/compare"
                  className="flex-1 rounded-lg border border-line px-3 py-2 text-center text-xs font-semibold text-ink-muted transition-colors hover:border-brand-soft/40 hover:text-brand-soft"
                >
                  Compare
                </Link>
                <Link
                  to="/calculator"
                  className="flex-1 rounded-lg bg-brand-soft px-3 py-2 text-center text-xs font-semibold text-surface transition-opacity hover:opacity-90"
                >
                  Budget
                </Link>
              </div>
            </article>
          ))}
        </div>

        {countryMatches.length > 0 && (
          <div className="mt-8 rounded-xl border border-line bg-surface-raised p-5">
            <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-ink-muted">
              Countries
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {countryMatches.map((country) => (
                <li
                  key={country.id}
                  className="rounded-full border border-line px-3 py-1 text-sm text-ink"
                >
                  {country.name}
                  <span className="ml-1 text-xs text-ink-muted">
                    {country.defaultCurrencyCode ?? ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!needle && (countries.data?.length ?? 0) > 0 && (
          <p className="mt-6 text-xs text-ink-muted">
            Coverage: {(countries.data ?? []).map((country) => country.name).join(", ")}.
            More destinations are added as observations are published — not before.
          </p>
        )}
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {PRINCIPLES.map((principle) => (
            <article key={principle.title} className="rounded-xl border border-line bg-surface-raised p-5">
              <h2 className="text-sm font-semibold text-brand">{principle.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{principle.body}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export default ExplorePage;
