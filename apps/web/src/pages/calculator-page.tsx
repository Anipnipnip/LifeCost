import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ProvenanceBadge } from "../components/provenance-badge";
import {
  calculateBudget,
  fetchMe,
  listCities,
  saveSimulation,
  type CalculatorResult,
} from "../lib/api";
import { formatMoney, formatPercent, titleCase } from "../lib/format";

const BASIS_LABEL: Record<string, string> = {
  "sample-observation": "Sample observation",
  "user-override": "Your override",
  missing: "No data",
};

export function CalculatorPage() {
  const queryClient = useQueryClient();
  const cities = useQuery({ queryKey: ["cities"], queryFn: () => listCities() });
  const me = useQuery({ queryKey: ["me"], queryFn: fetchMe, retry: false });

  const [city, setCity] = useState("");
  const [income, setIncome] = useState("15000000");
  const [household, setHousehold] = useState(1);
  const [result, setResult] = useState<CalculatorResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const autoRan = useRef(false);

  useEffect(() => {
    if (city || !cities.data || cities.data.length === 0) return;
    let cancelled = false;
    const first = cities.data[0];
    if (first) {
      setCity(first.slug);
      // Run once for the default city so the page is useful on first paint.
      if (!autoRan.current) {
        autoRan.current = true;
        void run(first.slug, "15000000", 1, cancelled);
      }
    }
    return () => {
      cancelled = true;
    };
  }, [cities.data, city]);

  async function run(
    citySlug: string,
    incomeValue: string,
    householdValue: number,
    cancelled = false,
  ) {
    const parsed = Number(incomeValue);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError("Enter a monthly income of zero or more.");
      return;
    }
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      const next = await calculateBudget({
        citySlug,
        monthlyNetIncome: parsed,
        householdSize: householdValue,
      });
      if (!cancelled) setResult(next);
    } catch (caught) {
      if (!cancelled) {
        setResult(null);
        setError(caught instanceof Error ? caught.message : "Calculation failed.");
      }
    } finally {
      if (!cancelled) setPending(false);
    }
  }

  const cityRecord = cities.data?.find((entry) => entry.slug === result?.city.slug);

  async function handleSave() {
    if (!result) return;
    try {
      await saveSimulation({
        citySlug: result.city.slug,
        title: `${result.city.name} · ${formatMoney(result.inputs.monthlyNetIncome, result.currencyCode)} income`,
        payload: result,
      });
      setSaved(true);
      await queryClient.invalidateQueries({ queryKey: ["simulations"] });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the simulation.");
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-soft">
            Budget simulator
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-brand sm:text-4xl">
            What does your income buy there?
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Essentials are built from observed unit prices and an explicit rule
            set. Every assumption is listed, and categories without data stay
            missing instead of quietly becoming zero.
          </p>
        </div>
        <Link
          to="/compare"
          className="rounded-lg border border-brand-soft/40 px-4 py-2 text-sm font-semibold text-brand-soft transition-colors hover:bg-brand-soft/10"
        >
          Compare cities →
        </Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        <form
          className="h-fit rounded-xl border border-line bg-surface-raised p-5"
          onSubmit={(event) => {
            event.preventDefault();
            void run(city, income, household);
          }}
        >
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Inputs
          </h2>

          <label htmlFor="calc-city" className="mt-4 block text-xs font-semibold text-ink-muted">
            City
          </label>
          <select
            id="calc-city"
            value={city}
            onChange={(event) => {
              const next = event.target.value;
              setCity(next);
              void run(next, income, household);
            }}
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
          >
            {cities.data?.map((entry) => (
              <option key={entry.slug} value={entry.slug}>
                {entry.name}, {entry.countryName} ({entry.currencyCode})
              </option>
            ))}
          </select>

          <label htmlFor="calc-income" className="mt-4 block text-xs font-semibold text-ink-muted">
            Monthly net income in {cityRecord?.currencyCode ?? "local currency"}
          </label>
          <input
            id="calc-income"
            type="number"
            min="0"
            step="100000"
            inputMode="numeric"
            value={income}
            onChange={(event) => setIncome(event.target.value)}
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm tabular-nums text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
          />

          <p className="mt-1.5 text-xs text-ink-muted">
            Enter the amount in {cityRecord?.currencyCode ?? "the city currency"}.
            Changing the city does not convert or rewrite this number.
          </p>

          <label htmlFor="calc-household" className="mt-4 block text-xs font-semibold text-ink-muted">
            Household size
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease household size"
              onClick={() => setHousehold((value) => Math.max(1, value - 1))}
              className="h-10 w-10 rounded-lg border border-line text-lg font-semibold text-ink-muted transition-colors hover:border-brand-soft/40 hover:text-brand-soft"
            >
              −
            </button>
            <output
              htmlFor="calc-household-value"
              className="flex h-10 flex-1 items-center justify-center rounded-lg border border-line bg-surface text-sm font-semibold tabular-nums text-ink"
            >
              {household}
            </output>
            <input id="calc-household-value" type="hidden" value={household} readOnly />
            <button
              type="button"
              aria-label="Increase household size"
              onClick={() => setHousehold((value) => Math.min(12, value + 1))}
              className="h-10 w-10 rounded-lg border border-line text-lg font-semibold text-ink-muted transition-colors hover:border-brand-soft/40 hover:text-brand-soft"
            >
              +
            </button>
          </div>

          <button
            type="submit"
            disabled={pending || !city}
            className="mt-5 w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Calculating…" : "Recalculate"}
          </button>

          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            Income is treated as take-home pay. No tax or one-off costs are
            modelled in this version.
          </p>
        </form>

        <div>
          {error && (
            <div role="alert" className="rounded-lg border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
              {error}
            </div>
          )}

          {!error && !result && (
            <p role="status" className="text-sm text-ink-muted">
              {cities.isPending ? "Loading cities…" : "Choose a city to start."}
            </p>
          )}

          {result && (
            <div className="flex flex-col gap-4">
              <ProvenanceBadge provenance={result.provenance} />

              <div className="grid gap-4 sm:grid-cols-3">
                <article className="rounded-xl border border-line bg-surface-raised p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    Essentials / month
                  </p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-brand">
                    {formatMoney(result.totals.monthlyEssentialsMajor, result.currencyCode)}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {formatMoney(result.totals.annualEssentialsMajor, result.currencyCode)} per year
                  </p>
                </article>

                <article className="rounded-xl border border-line bg-surface-raised p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    Left after essentials
                  </p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-brand">
                    {formatMoney(result.totals.monthlyRemainingMajor, result.currencyCode)}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Savings rate {formatPercent(result.totals.savingsRatePercent)}
                  </p>
                </article>

                <article className="rounded-xl border border-line bg-surface-raised p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    Data coverage
                  </p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-brand">
                    {result.totals.completeness.coveragePercent.toFixed(0)}%
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {result.totals.completeness.categoriesProvided} provided ·{" "}
                    {result.totals.completeness.categoriesMissing} missing
                  </p>
                </article>
              </div>

              <div className="overflow-hidden rounded-xl border border-line bg-surface-raised">
                <table className="w-full border-collapse text-sm">
                  <caption className="sr-only">
                    Monthly essentials for {result.city.name} with a household of{" "}
                    {result.inputs.householdSize}
                  </caption>
                  <thead>
                    <tr className="border-b border-line text-left text-xs uppercase tracking-[0.12em] text-ink-muted">
                      <th scope="col" className="px-4 py-3 font-semibold">Category</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Rule</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Monthly</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.categories.map((category) => (
                      <tr key={category.categoryCode} className="border-b border-line/70 last:border-0">
                        <th scope="row" className="px-4 py-3 text-left align-top font-medium text-ink">
                          {category.categoryName}
                          {category.note && (
                            <span className="mt-0.5 block text-xs font-normal text-ink-muted">
                              {category.note}
                            </span>
                          )}
                        </th>
                        <td className="px-4 py-3 align-top">
                          <span
                            className={
                              category.basis === "missing"
                                ? "inline-flex rounded-full border border-line px-2 py-0.5 text-xs font-medium text-ink-muted"
                                : "inline-flex rounded-full border border-brand-soft/30 bg-brand-soft/10 px-2 py-0.5 text-xs font-medium text-brand-soft"
                            }
                          >
                            {BASIS_LABEL[category.basis] ?? titleCase(category.basis)}
                            {category.multiplier !== 1 && category.basis !== "missing" && (
                              <span className="ml-1 tabular-nums">×{category.multiplier}</span>
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right align-top font-medium tabular-nums text-ink">
                          {formatMoney(category.adjustedMonthlyMajor, result.currencyCode)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {result.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-600/30 bg-amber-500/10 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800 dark:text-amber-300">
                    Warnings
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800 dark:text-amber-300">
                    {result.warnings.map((warning) => (
                      <li key={warning.code}>{warning.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              <details className="rounded-xl border border-line bg-surface-raised px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-ink">
                  Assumptions ({result.assumptions.length}) · rules {result.version}
                </summary>
                <ul className="mt-3 space-y-2 text-sm text-ink-muted">
                  {result.assumptions.map((assumption) => (
                    <li key={assumption.code}>
                      <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-brand-soft">
                        {assumption.code}
                      </code>{" "}
                      {assumption.text}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-ink-muted">{result.meta.disclaimer}</p>
              </details>

              <div className="flex flex-wrap items-center gap-3">
                {me.data?.user ? (
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={saved}
                    className="rounded-lg bg-brand-soft px-4 py-2 text-sm font-semibold text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {saved ? "Saved ✓" : "Save this simulation"}
                  </button>
                ) : (
                  <Link
                    to="/account"
                    className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink-muted transition-colors hover:border-brand-soft/40 hover:text-brand-soft"
                  >
                    Sign in to save simulations
                  </Link>
                )}
                <span className="text-xs text-ink-muted">
                  Generated {new Date(result.meta.generatedAt).toLocaleString("en-GB")}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
