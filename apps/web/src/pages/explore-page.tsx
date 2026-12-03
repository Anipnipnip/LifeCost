import { type FormEvent, useEffect, useRef, useState } from "react";
import { PlannedPanel } from "../components/planned-panel";

interface Country {
  id: string;
  iso2: string;
  iso3: string;
  name: string;
  region: string;
  subregion: string | null;
  capital: string | null;
  defaultCurrencyCode: string | null;
}

export function ExplorePage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [query, setQuery] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("http://localhost:4000/api/v1/countries")
      .then((res) => {
        if (!res.ok) throw new Error("Gagal ambil daftar negara");
        return res.json();
      })
      .then((data: { data: Country[] }) => {
        setCountries(data.data ?? []);
      })
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Gagal memuat daftar negara",
        );
      });
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(null);
    setSelectedCountry(null);

    if (!query.trim()) {
      setSubmitted("Ketik negara atau kota untuk mencari.");
      return;
    }

    const found = countries.find((c) =>
      c.name.toLowerCase().includes(query.trim().toLowerCase()),
    );

    if (found) {
      setSelectedCountry(found);
    } else {
      setSubmitted(
        `"${query.trim()}" belum ada di daftar negara. Masih banyak negara yang belum tersedia di M2.`,
      );
    }
  }

  const filteredCountries = countries.filter((c) =>
    c.name.toLowerCase().includes(query.toLowerCase()),
  );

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
          destinations — with the source, date, and confidence of every figure
          in plain sight.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-brand-soft/30 bg-brand-soft/5 px-4 py-3 text-sm text-brand"
          >
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-8 flex w-full max-w-xl flex-col gap-2 rounded-xl border border-line bg-surface-raised p-2 shadow-sm sm:flex-row"
        >
          <label htmlFor="destination-search" className="sr-only">
            Search a country or city
          </label>
          <input
            ref={inputRef}
            id="destination-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a country or city — e.g. Tokyo, Berlin, Jakarta"
            className="min-w-0 flex-1 rounded-lg bg-transparent px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
          />
          <button
            type="submit"
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-surface transition-colors hover:bg-brand-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/60"
          >
            Explore
          </button>
        </form>

        {submitted !== null && (
          <div
            role="status"
            className="mt-4 max-w-xl rounded-lg border border-line bg-surface-raised px-4 py-3 text-sm text-ink-muted"
          >
            {submitted ? `"${submitted}"` : "Type a destination to search."}
          </div>
        )}

        {selectedCountry && (
          <section
            role="status"
            className="mt-6 max-w-xl rounded-xl border border-brand-soft bg-surface-raised px-4 py-3 sm:px-6 sm:py-4"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-soft">
              Destination found
            </p>
            <h2 className="mt-1 text-lg font-semibold text-ink sm:text-xl">
              {selectedCountry.name} ({selectedCountry.iso2})
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Region: {selectedCountry.region}{selectedCountry.subregion ? ` · ${selectedCountry.subregion}` : ""}
              {selectedCountry.defaultCurrencyCode ? ` · Currency: ${selectedCountry.defaultCurrencyCode}` : ""}
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(null);
                setSelectedCountry(null);
                inputRef?.current?.focus();
              }}
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-soft hover:text-brand focus-visible:underline focus-visible:ring-2 focus-visible:ring-brand-soft"
            >
              Pilih negara lain
            </button>
          </section>
        )}

        {countries.length > 0 && query.trim() && !selectedCountry && !submitted && (
          <section className="mt-6 max-w-xl rounded-lg border border-line bg-surface-raised p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-soft">
              Matches
            </p>
            <ul className="mt-2 space-y-2">
              {filteredCountries.slice(0, 8).map((country) => (
                <li key={country.id} className="rounded-lg p-3 bg-surface hover:bg-line/30 cursor-pointer transition-colors">
                  <span className="text-sm font-medium text-ink">{country.name}</span>
                  <span className="ml-2 text-xs text-ink-muted">{country.iso2}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "Provenance on every number",
              body: "Each published observation keeps its source, collection date, and quality context attached.",
            },
            {
              title: "Missing is not zero",
              body: "No fabricated averages and no silent gaps. Unknown values stay visibly unknown.",
            },
            {
              title: "Built for verification",
              body: "API contracts are shared with the web client, so drift breaks loudly instead of quietly.",
            },
          ].map((principle) => (
            <article
              key={principle.title}
              className="rounded-xl border border-line bg-surface-raised p-5"
            >
              <h2 className="text-sm font-semibold text-brand">
                {principle.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {principle.body}
              </p>
            </article>
          ))}

          <PlannedPanel
            milestone="M2–M4"
            title="Destination data and comparisons"
            className="mt-6"
          >
            <p>
              Country and city profiles, cost observations, and side-by-side
              comparisons are specified in the PRD but intentionally not
              implemented in this foundation build.
            </p>
          </PlannedPanel>
        </div>
      </section>
    </>
  );
}

export default ExplorePage;
