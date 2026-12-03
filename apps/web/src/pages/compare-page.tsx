import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ProvenanceBadge } from "../components/provenance-badge";
import {
  compareCities,
  fetchFx,
  listCities,
  type ComparisonRow,
} from "../lib/api";
import { formatMoney, formatPercent, formatRatio, toIdr } from "../lib/format";

function AmountCell({
  amountMajor,
  currencyCode,
  idrValue,
}: {
  amountMajor: string | null;
  currencyCode: string;
  idrValue: number | null;
}) {
  if (amountMajor === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-ink-muted">
        No observation
      </span>
    );
  }
  return (
    <span className="flex flex-col">
      <span className="font-medium tabular-nums text-ink">
        {formatMoney(amountMajor, currencyCode)}
      </span>
      {currencyCode !== "IDR" && idrValue !== null && (
        <span className="text-xs tabular-nums text-ink-muted">
          ≈ {formatMoney(idrValue, "IDR")}
        </span>
      )}
    </span>
  );
}

function DifferenceChip({ row }: { row: ComparisonRow }) {
  if (row.missing || row.percentDifference === null) {
    return <span className="text-xs text-ink-muted">Not comparable</span>;
  }
  const dearer = row.percentDifference > 0;
  const flat = Math.abs(row.percentDifference) < 0.05;
  return (
    <span
      className={
        flat
          ? "inline-flex rounded-full border border-line px-2 py-0.5 text-xs font-medium text-ink-muted"
          : dearer
            ? "inline-flex rounded-full border border-amber-600/30 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
            : "inline-flex rounded-full border border-brand-soft/30 bg-brand-soft/10 px-2 py-0.5 text-xs font-semibold text-brand-soft"
      }
    >
      {formatPercent(row.percentDifference)}
    </span>
  );
}

function Bar({ ratio }: { ratio: number | null }) {
  if (ratio === null) {
    return <div className="h-1.5 w-full rounded-full bg-line" aria-hidden="true" />;
  }
  const width = Math.min(100, Math.max(4, (ratio / (1 + ratio)) * 100));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line" aria-hidden="true">
      <div
        className={ratio >= 1 ? "h-full rounded-full bg-amber-500/70" : "h-full rounded-full bg-brand-soft/70"}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export function ComparePage() {
  const cities = useQuery({ queryKey: ["cities"], queryFn: () => listCities() });
  const fx = useQuery({ queryKey: ["fx"], queryFn: fetchFx });
  const [base, setBase] = useState("");
  const [target, setTarget] = useState("");

  useEffect(() => {
    if (base || !cities.data || cities.data.length === 0) return;
    const first = cities.data[0];
    const second = cities.data.find((city) => city.slug !== first?.slug);
    if (first) setBase(first.slug);
    if (second) setTarget(second.slug);
  }, [cities.data, base]);

  const comparison = useQuery({
    queryKey: ["compare", base, target],
    queryFn: () => compareCities(base, target),
    enabled: Boolean(base && target && base !== target),
  });

  const rates = fx.data?.rates;
  const result = comparison.data;
  const sameCurrency = result ? result.base.currencyCode === result.target.currencyCode : false;

  const baseIdr = result
    ? toIdr(result.base.totalMonthlyMajor, result.base.currencyCode, rates)
    : null;
  const targetIdr = result
    ? toIdr(result.target.totalMonthlyMajor, result.target.currencyCode, rates)
    : null;
  const ratio =
    baseIdr !== null && targetIdr !== null && baseIdr > 0 ? targetIdr / baseIdr : null;

  function swap() {
    setBase(target);
    setTarget(base);
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-soft">
            Comparison
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-brand sm:text-4xl">
            Compare two destinations
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
            The same basket, category by category. Every row shows the unit being
            measured and keeps missing observations visible instead of counting
            them as zero.
          </p>
        </div>
        <Link
          to="/calculator"
          className="rounded-lg border border-brand-soft/40 px-4 py-2 text-sm font-semibold text-brand-soft transition-colors hover:bg-brand-soft/10"
        >
          Try the calculator →
        </Link>
      </div>

      <div className="mt-6">
        <ProvenanceBadge provenance={result?.provenance ?? null} />
      </div>

      <div className="mt-6 grid gap-3 rounded-xl border border-line bg-surface-raised p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
        <div>
          <label htmlFor="base-city" className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Base city
          </label>
          <select
            id="base-city"
            value={base}
            onChange={(event) => setBase(event.target.value)}
            className="mt-2 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
          >
            {cities.data?.map((city) => (
              <option key={city.slug} value={city.slug}>
                {city.name}, {city.countryName} ({city.currencyCode})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={swap}
          aria-label="Swap base and target cities"
          className="mx-auto rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink-muted transition-colors hover:border-brand-soft/40 hover:text-brand-soft"
        >
          ⇄ Swap
        </button>

        <div>
          <label htmlFor="target-city" className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Target city
          </label>
          <select
            id="target-city"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            className="mt-2 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft/50"
          >
            {cities.data?.map((city) => (
              <option key={city.slug} value={city.slug}>
                {city.name}, {city.countryName} ({city.currencyCode})
              </option>
            ))}
          </select>
        </div>
      </div>

      {cities.isPending && (
        <p role="status" className="mt-6 text-sm text-ink-muted">
          Loading cities…
        </p>
      )}

      {cities.isError && (
        <div role="alert" className="mt-6 rounded-lg border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          Could not load cities. Is the API running on port 4000?
        </div>
      )}

      {base && target && base === target && (
        <p role="status" className="mt-6 rounded-lg border border-line bg-surface-raised px-4 py-3 text-sm text-ink-muted">
          Pick two different cities to see a comparison.
        </p>
      )}

      {comparison.isPending && base && target && base !== target && (
        <p role="status" className="mt-6 text-sm text-ink-muted">
          Comparing {base} and {target}…
        </p>
      )}

      {comparison.isError && (
        <div role="alert" className="mt-6 rounded-lg border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {comparison.error instanceof Error ? comparison.error.message : "Comparison failed."}
        </div>
      )}

      {result && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <article className="rounded-xl border border-line bg-surface-raised p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                {result.base.name} · monthly basket
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-brand">
                {formatMoney(result.base.totalMonthlyMajor, result.base.currencyCode)}
              </p>
              {result.base.currencyCode !== "IDR" && baseIdr !== null && (
                <p className="mt-1 text-xs tabular-nums text-ink-muted">
                  ≈ {formatMoney(baseIdr, "IDR")}
                </p>
              )}
              <p className="mt-3 text-xs text-ink-muted">
                {result.base.observationCount} of {result.rows.length} categories observed
              </p>
            </article>

            <article className="rounded-xl border border-brand-soft/40 bg-brand-soft/5 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-soft">
                Target vs base ({result.totals.comparisonBasis === "same-currency" ? "same currency" : "USD normalised"})
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-brand">
                {ratio !== null ? formatRatio(ratio) : "—"}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {result.totals.percentDifference !== null
                  ? `${formatPercent(result.totals.percentDifference)} difference across ${result.totals.comparableCategories} comparable categories`
                  : "Currencies differ and no FX rate is available for totals"}
              </p>
              <p className="mt-3 text-xs text-ink-muted">
                {result.totals.comparableCategories} comparable ·{" "}
                {result.totals.missingCategories} missing
              </p>
            </article>

            <article className="rounded-xl border border-line bg-surface-raised p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                {result.target.name} · monthly basket
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-brand">
                {formatMoney(result.target.totalMonthlyMajor, result.target.currencyCode)}
              </p>
              {result.target.currencyCode !== "IDR" && targetIdr !== null && (
                <p className="mt-1 text-xs tabular-nums text-ink-muted">
                  ≈ {formatMoney(targetIdr, "IDR")}
                </p>
              )}
              <p className="mt-3 text-xs text-ink-muted">
                {result.target.observationCount} of {result.rows.length} categories observed
              </p>
            </article>
          </div>

          <div className="mt-8 overflow-hidden rounded-xl border border-line bg-surface-raised">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <caption className="sr-only">
                  Category-by-category comparison between {result.base.name} and{" "}
                  {result.target.name}
                </caption>
                <thead>
                  <tr className="border-b border-line text-left text-xs uppercase tracking-[0.12em] text-ink-muted">
                    <th scope="col" className="px-4 py-3 font-semibold">Category</th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      {result.base.name} ({result.base.currencyCode})
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      {result.target.name} ({result.target.currencyCode})
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">Difference ({result.rows[0]?.comparisonBasis === "same-currency" ? "direct" : "USD normalized"})</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.categoryCode} className="border-b border-line/70 last:border-0">
                      <th scope="row" className="px-4 py-3 text-left align-top font-medium text-ink">
                        <span className="block">{row.categoryName}</span>
                        <span className="mt-0.5 block text-xs font-normal text-ink-muted">
                          {row.measurementName} · per {row.unit.toLowerCase()}
                        </span>
                      </th>
                      <td className="px-4 py-3 align-top">
                        <AmountCell
                          amountMajor={row.base.amountMajor}
                          currencyCode={row.base.currencyCode}
                          idrValue={toIdr(row.base.amountMajor, row.base.currencyCode, rates)}
                        />
                      </td>
                      <td className="px-4 py-3 align-top">
                        <AmountCell
                          amountMajor={row.target.amountMajor}
                          currencyCode={row.target.currencyCode}
                          idrValue={toIdr(row.target.amountMajor, row.target.currencyCode, rates)}
                        />
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-col gap-2">
                          <DifferenceChip row={row} />
                          <Bar ratio={row.ratio} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-4 max-w-3xl text-xs leading-relaxed text-ink-muted">
            IDR values are a supplementary conversion using the illustrative FX
            table, not a quote. Totals only add up categories where both cities
            have an observation, so a city with gaps never looks cheaper by
            accident. {result.provenance.note}
          </p>
        </>
      )}
    </section>
  );
}

export default ComparePage;
