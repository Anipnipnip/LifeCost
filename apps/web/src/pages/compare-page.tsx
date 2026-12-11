import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ProvenanceBadge } from "../components/provenance-badge";
import {
  type ComparisonRow,
  compareCities,
  fetchFx,
  listCities,
} from "../lib/api";
import { formatMoney, formatPercent, formatRatio, toIdr } from "../lib/format";
import { useI18n } from "../lib/i18n";

function AmountCell({
  amountMajor,
  currencyCode,
  idrValue,
  noDataLabel,
  approxLabel,
}: {
  amountMajor: string | null;
  currencyCode: string;
  idrValue: number | null;
  noDataLabel: string;
  approxLabel: string;
}) {
  if (amountMajor === null) {
    return (
      <span className="inline-flex border border-line px-1.5 py-0.5 text-[11px] text-ink-muted">
        {noDataLabel}
      </span>
    );
  }
  return (
    <span className="flex flex-col">
      <span className="text-xs font-semibold tabular-nums text-ink sm:text-sm">
        {formatMoney(amountMajor, currencyCode)}
      </span>
      {currencyCode !== "IDR" && idrValue !== null && (
        <span className="text-[11px] tabular-nums text-ink-muted">
          {approxLabel} {formatMoney(idrValue, "IDR")}
        </span>
      )}
    </span>
  );
}

function DifferenceChip({
  row,
  notComparableLabel,
}: {
  row: ComparisonRow;
  notComparableLabel: string;
}) {
  if (row.missing || row.percentDifference === null) {
    return <span className="text-xs text-ink-muted">{notComparableLabel}</span>;
  }
  const dearer = row.percentDifference > 0;
  const flat = Math.abs(row.percentDifference) < 0.05;
  return (
    <span
      className={
        flat
          ? "inline-flex border border-line px-2 py-0.5 text-xs font-medium text-ink-muted"
          : dearer
            ? "inline-flex border border-amber-600/35 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
            : "inline-flex border border-brand-soft/35 bg-brand-soft/10 px-2 py-0.5 text-xs font-semibold text-brand-soft"
      }
    >
      {formatPercent(row.percentDifference)}
    </span>
  );
}

function RatioBar({ ratio }: { ratio: number | null }) {
  if (ratio === null) {
    return <div className="h-1.5 w-full bg-line" aria-hidden="true" />;
  }
  const width = Math.min(100, Math.max(4, (ratio / (1 + ratio)) * 100));
  return (
    <div className="h-1.5 w-full overflow-hidden bg-line" aria-hidden="true">
      <div
        className={
          ratio >= 1 ? "h-full bg-amber-600/75" : "h-full bg-brand-soft"
        }
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export function ComparePage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const cities = useQuery({
    queryKey: ["cities"],
    queryFn: () => listCities(),
  });
  const fx = useQuery({ queryKey: ["fx"], queryFn: fetchFx });

  const [base, setBase] = useState(searchParams.get("base") ?? "");
  const [target, setTarget] = useState(searchParams.get("target") ?? "");

  useEffect(() => {
    if (!cities.data || cities.data.length === 0) return;
    const validSlugs = new Set(cities.data.map((c) => c.slug));
    const paramBase = searchParams.get("base");
    const paramTarget = searchParams.get("target");

    const nextBase =
      paramBase && validSlugs.has(paramBase)
        ? paramBase
        : base && validSlugs.has(base)
          ? base
          : (cities.data.find((c) => c.slug === "jakarta")?.slug ??
            cities.data[0]?.slug ??
            "");

    const nextTarget =
      paramTarget && validSlugs.has(paramTarget) && paramTarget !== nextBase
        ? paramTarget
        : target && validSlugs.has(target) && target !== nextBase
          ? target
          : (cities.data.find((c) => c.slug === "berlin" && c.slug !== nextBase)
              ?.slug ??
            cities.data.find((c) => c.slug !== nextBase)?.slug ??
            "");

    if (nextBase !== base) setBase(nextBase);
    if (nextTarget !== target) setTarget(nextTarget);
  }, [cities.data, searchParams, base, target]);

  const updateSelection = (nextBase: string, nextTarget: string) => {
    setBase(nextBase);
    setTarget(nextTarget);
    const nextParams = new URLSearchParams();
    if (nextBase) nextParams.set("base", nextBase);
    if (nextTarget) nextParams.set("target", nextTarget);
    setSearchParams(nextParams, { replace: true });
  };

  const comparison = useQuery({
    queryKey: ["compare", base, target],
    queryFn: () => compareCities(base, target),
    enabled: Boolean(base && target && base !== target),
  });

  const rates = fx.data?.rates;
  const result = comparison.data;
  const baseIdr = result
    ? toIdr(result.base.totalMonthlyMajor, result.base.currencyCode, rates)
    : null;
  const targetIdr = result
    ? toIdr(result.target.totalMonthlyMajor, result.target.currencyCode, rates)
    : null;
  const ratio =
    baseIdr !== null && targetIdr !== null && baseIdr > 0
      ? targetIdr / baseIdr
      : null;

  return (
    <section className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight text-brand sm:text-2xl">
            {t.compare.title}
          </h1>
          <ProvenanceBadge provenance={result?.provenance ?? null} />
        </div>
        <Link
          to={
            target
              ? `/calculator?city=${encodeURIComponent(target)}`
              : "/calculator"
          }
          className="border border-brand-soft/45 bg-surface-raised px-3 py-1.5 text-xs font-semibold text-brand-soft hover:bg-brand-soft/10"
        >
          {t.compare.tryCalculator}
        </Link>
      </div>

      {/* Group 1: City Selectors */}
      <div className="mt-4 grid gap-2 border border-line bg-surface-raised p-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end sm:p-4">
        <div>
          <label
            htmlFor="base-city"
            className="text-[10px] font-semibold uppercase text-ink-muted"
          >
            {t.compare.baseCity}
          </label>
          <select
            id="base-city"
            value={base}
            onChange={(event) => updateSelection(event.target.value, target)}
            className="mt-1 w-full border border-line bg-surface px-2.5 py-2 text-sm text-ink focus:border-brand-soft focus:outline-none"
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
          onClick={() => updateSelection(target, base)}
          aria-label={t.compare.swapLabel}
          className="inline-flex items-center justify-center gap-1.5 border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-muted hover:border-brand-soft hover:text-brand cursor-pointer"
        >
          <ArrowLeftRight className="size-3.5" />
          {t.compare.swapCities}
        </button>

        <div>
          <label
            htmlFor="target-city"
            className="text-[10px] font-semibold uppercase text-ink-muted"
          >
            {t.compare.targetCity}
          </label>
          <select
            id="target-city"
            value={target}
            onChange={(event) => updateSelection(base, event.target.value)}
            className="mt-1 w-full border border-line bg-surface px-2.5 py-2 text-sm text-ink focus:border-brand-soft focus:outline-none"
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
        <p role="status" className="mt-4 text-xs text-ink-muted">
          {t.compare.loadingCities}
        </p>
      )}
      {cities.isError && (
        <div
          role="alert"
          className="mt-4 border-l-2 border-amber-600 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
        >
          {t.compare.apiError}
        </div>
      )}
      {base && target && base === target && (
        <p
          role="status"
          className="mt-4 border border-line bg-surface-raised px-3 py-2 text-xs text-ink-muted"
        >
          {t.compare.pickDifferent}
        </p>
      )}
      {comparison.isPending && base && target && base !== target && (
        <p role="status" className="mt-4 text-xs text-ink-muted">
          {t.compare.comparing}
        </p>
      )}

      {result && (
        <>
          {/* Group 2: Summary Ratio Cards */}
          <div className="mt-4 grid grid-cols-1 border border-line bg-surface-raised sm:grid-cols-3">
            <article className="border-b border-line p-4 sm:border-b-0 sm:border-r">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                {result.base.name} · {t.compare.monthlyLabel}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-brand">
                {formatMoney(
                  result.base.totalMonthlyMajor,
                  result.base.currencyCode,
                )}
              </p>
              {result.base.currencyCode !== "IDR" && baseIdr !== null && (
                <p className="text-xs tabular-nums text-ink-muted">
                  {t.common.approxIdr} {formatMoney(baseIdr, "IDR")}
                </p>
              )}
            </article>

            <article className="border-b border-line bg-brand-soft/6 p-4 sm:border-b-0 sm:border-r">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-soft">
                {t.compare.ratioLabel} (
                {result.totals.comparisonBasis === "same-currency"
                  ? t.compare.sameCurrency
                  : t.compare.usdNormalized}
                )
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-semibold tabular-nums text-brand">
                  {ratio !== null ? formatRatio(ratio) : "—"}
                </span>
                {result.totals.percentDifference !== null && (
                  <span className="text-xs text-ink-muted">
                    ({formatPercent(result.totals.percentDifference)})
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-ink-muted">
                {result.totals.comparableCategories} {t.compare.comparableLabel}{" "}
                · {result.totals.missingCategories} {t.compare.missingLabel}
              </p>
            </article>

            <article className="p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                {result.target.name} · {t.compare.monthlyLabel}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-brand">
                {formatMoney(
                  result.target.totalMonthlyMajor,
                  result.target.currencyCode,
                )}
              </p>
              {result.target.currencyCode !== "IDR" && targetIdr !== null && (
                <p className="text-xs tabular-nums text-ink-muted">
                  {t.common.approxIdr} {formatMoney(targetIdr, "IDR")}
                </p>
              )}
            </article>
          </div>

          {/* Group 3A: Smartphone Stacked Comparison Rows (< md) */}
          <div className="mt-4 space-y-2 md:hidden">
            {result.rows.map((row) => (
              <article
                key={row.categoryCode}
                className="border border-line bg-surface-raised p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-ink">
                    {t.categories[row.categoryCode] ?? row.categoryName}
                  </h2>
                  <DifferenceChip
                    row={row}
                    notComparableLabel={t.common.notComparable}
                  />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-3 border-t border-line/60 pt-2">
                  <div>
                    <span className="block text-[10px] uppercase text-ink-muted">
                      {result.base.name}
                    </span>
                    <AmountCell
                      amountMajor={row.base.amountMajor}
                      currencyCode={row.base.currencyCode}
                      idrValue={toIdr(
                        row.base.amountMajor,
                        row.base.currencyCode,
                        rates,
                      )}
                      noDataLabel={t.common.noData}
                      approxLabel={t.common.approxIdr}
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-ink-muted">
                      {result.target.name}
                    </span>
                    <AmountCell
                      amountMajor={row.target.amountMajor}
                      currencyCode={row.target.currencyCode}
                      idrValue={toIdr(
                        row.target.amountMajor,
                        row.target.currencyCode,
                        rates,
                      )}
                      noDataLabel={t.common.noData}
                      approxLabel={t.common.approxIdr}
                    />
                  </div>
                </div>
                <div className="mt-2">
                  <RatioBar ratio={row.ratio} />
                </div>
              </article>
            ))}
          </div>

          {/* Group 3B: Desktop Comparison Table (md+) */}
          <div className="mt-4 hidden overflow-hidden border border-line bg-surface-raised md:block">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                {result.base.name} vs {result.target.name}
              </caption>
              <thead>
                <tr className="border-b border-line bg-surface/60 text-left text-[11px] uppercase text-ink-muted">
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t.compare.colCategory}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {result.base.name} ({result.base.currencyCode})
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {result.target.name} ({result.target.currencyCode})
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {t.compare.colDifference}
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr
                    key={row.categoryCode}
                    className="border-b border-line/70 last:border-0"
                  >
                    <th
                      scope="row"
                      className="px-4 py-3 text-left align-top font-medium text-ink"
                    >
                      {t.categories[row.categoryCode] ?? row.categoryName}
                    </th>
                    <td className="px-4 py-3 align-top">
                      <AmountCell
                        amountMajor={row.base.amountMajor}
                        currencyCode={row.base.currencyCode}
                        idrValue={toIdr(
                          row.base.amountMajor,
                          row.base.currencyCode,
                          rates,
                        )}
                        noDataLabel={t.common.noData}
                        approxLabel={t.common.approxIdr}
                      />
                    </td>
                    <td className="px-4 py-3 align-top">
                      <AmountCell
                        amountMajor={row.target.amountMajor}
                        currencyCode={row.target.currencyCode}
                        idrValue={toIdr(
                          row.target.amountMajor,
                          row.target.currencyCode,
                          rates,
                        )}
                        noDataLabel={t.common.noData}
                        approxLabel={t.common.approxIdr}
                      />
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-col gap-1.5">
                        <DifferenceChip
                          row={row}
                          notComparableLabel={t.common.notComparable}
                        />
                        <RatioBar ratio={row.ratio} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-xs text-ink-muted">{t.compare.footnote}</p>
        </>
      )}
    </section>
  );
}

export default ComparePage;
