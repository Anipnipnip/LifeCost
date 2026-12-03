import { type FormEvent, useState } from "react";
import { PlannedPanel } from "../components/planned-panel";

const principles = [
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
];

export function ExplorePage() {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(query.trim());
  }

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

        <form
          onSubmit={handleSubmit}
          className="mt-8 flex w-full max-w-xl flex-col gap-2 rounded-xl border border-line bg-surface-raised p-2 shadow-sm sm:flex-row"
        >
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
            {submitted
              ? `"${submitted}" is not searchable yet — destination data lands in M2.`
              : "Type a destination to search. Destination data lands in M2."}
          </div>
        )}
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {principles.map((principle) => (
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
        </div>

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
      </section>
    </>
  );
}
